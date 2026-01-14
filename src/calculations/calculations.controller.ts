import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Res,
  HttpStatus,
  HttpException,
  ParseIntPipe,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Response } from 'express';
import * as fs from 'fs';

const HTTP_STATUS_TOO_EARLY = 425;
import { CalculationsService } from './calculations.service';
import { I18nService } from '../i18n';
import {
  CreateFreeCalculationDto,
  CreatePaidCalculationDto,
  SendEmailDto,
} from './dto';

@ApiTags('Calculations')
@Controller('api/v1')
export class CalculationsController {
  private readonly logger = new Logger(CalculationsController.name);

  constructor(
    private calculationsService: CalculationsService,
    private i18n: I18nService,
  ) {}

  @Post('calculate/free')
  @ApiOperation({ summary: 'Create free numerology calculation' })
  @ApiResponse({ status: 200, description: 'Calculation created successfully' })
  @ApiResponse({ status: 422, description: 'Validation failed' })
  async calculateFree(@Body() dto: CreateFreeCalculationDto) {
    const locale = dto.locale || this.i18n.getLocale();
    this.i18n.setLocale(locale);

    try {
      const calculation = await this.calculationsService.createFreeCalculation(
        dto.person1_date,
        dto.person2_date,
        locale,
      );

      this.logger.log(`Free calculation created: ${calculation.id}`);

      // TODO: Dispatch GeneratePdfReportJob via Bull queue

      return {
        success: true,
        message: this.i18n.trans('api.messages.calculation_completed'),
        data: {
          calculation_id: Number(calculation.id),
          secret_code: calculation.secretCode,
          type: 'free',
          pdf_url: this.calculationsService.getPdfUrl(calculation),
        },
      };
    } catch (error) {
      this.logger.error('Free calculation failed', error);
      throw new HttpException(
        {
          success: false,
          message: 'Failed to create calculation',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('calculate/paid')
  @ApiOperation({ summary: 'Create paid numerology calculation' })
  @ApiResponse({
    status: 200,
    description: 'Calculation created with checkout URL',
  })
  @ApiResponse({ status: 422, description: 'Validation failed' })
  async calculatePaid(@Body() dto: CreatePaidCalculationDto) {
    const locale = dto.locale || this.i18n.getLocale();
    this.i18n.setLocale(locale);

    try {
      const calculation = await this.calculationsService.createPaidCalculation(
        dto.person1_date,
        dto.person2_date,
        dto.tier,
        locale,
      );

      this.logger.log(
        `Paid calculation created: ${calculation.id}, tier: ${dto.tier}`,
      );

      // TODO: Create payment and checkout session via PaymentsService

      return {
        success: true,
        message: this.i18n.trans('api.messages.calculation_created'),
        data: {
          calculation_id: Number(calculation.id),
          secret_code: calculation.secretCode,
          tier: dto.tier,
          // payment_id, checkout_url, amount, currency will be added by PaymentsService
        },
      };
    } catch (error) {
      this.logger.error('Paid calculation failed', error);
      throw new HttpException(
        {
          success: false,
          message: 'Failed to create paid calculation',
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('calculations/:id')
  @ApiOperation({ summary: 'Get calculation by ID' })
  @ApiResponse({ status: 200, description: 'Calculation found' })
  @ApiResponse({ status: 404, description: 'Calculation not found' })
  async show(@Param('id', ParseIntPipe) id: number) {
    const calculation = await this.calculationsService.findById(BigInt(id));

    if (!calculation) {
      throw new HttpException(
        { success: false, message: 'Calculation not found' },
        HttpStatus.NOT_FOUND,
      );
    }

    const payment = (
      calculation as typeof calculation & { payment?: { status: string } }
    ).payment;

    return {
      success: true,
      data: {
        id: Number(calculation.id),
        type: calculation.type,
        person1_date: calculation.person1Date.toISOString().split('T')[0],
        person2_date: calculation.person2Date.toISOString().split('T')[0],
        locale: calculation.locale,
        pdf_ready: this.calculationsService.hasPdf(calculation),
        pdf_url: this.calculationsService.getPdfUrl(calculation),
        payment_status: payment?.status ?? null,
        created_at: calculation.createdAt.toISOString(),
      },
    };
  }

  @Get('calculations/:secretCode/pdf')
  @ApiOperation({ summary: 'Download PDF report by secret code' })
  @ApiResponse({ status: 200, description: 'PDF file' })
  @ApiResponse({ status: 404, description: 'Calculation not found' })
  @ApiResponse({ status: 425, description: 'PDF is still being generated' })
  async downloadPdf(
    @Param('secretCode') secretCode: string,
    @Res() res: Response,
  ) {
    if (!/^[a-f0-9]{32}$/.test(secretCode)) {
      throw new HttpException(
        { success: false, message: 'Invalid secret code format' },
        HttpStatus.BAD_REQUEST,
      );
    }

    const calculation =
      await this.calculationsService.findBySecretCode(secretCode);

    if (!calculation) {
      this.logger.warn(`PDF download - calculation not found: ${secretCode}`);
      throw new HttpException(
        { success: false, message: 'Calculation not found' },
        HttpStatus.NOT_FOUND,
      );
    }

    if (!this.calculationsService.hasPdf(calculation)) {
      return res.status(425).json({
        success: false,
        message: 'PDF is being generated, please try again in a few seconds',
      });
    }

    const pdfPath = this.calculationsService.getPdfFullPath(calculation);
    if (!pdfPath || !fs.existsSync(pdfPath)) {
      throw new HttpException(
        { success: false, message: 'PDF file not found' },
        HttpStatus.NOT_FOUND,
      );
    }

    this.logger.log(`PDF downloaded: ${calculation.id}`);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="numerology-compatibility-report.pdf"',
    );
    fs.createReadStream(pdfPath).pipe(res);
  }

  @Post('calculations/send-email')
  @ApiOperation({ summary: 'Send PDF report to email' })
  @ApiResponse({ status: 200, description: 'Email scheduled' })
  @ApiResponse({ status: 404, description: 'Calculation not found' })
  @ApiResponse({ status: 425, description: 'PDF is not ready yet' })
  async sendEmail(@Body() dto: SendEmailDto) {
    const calculation = await this.calculationsService.findBySecretCode(
      dto.secret_code,
    );

    if (!calculation) {
      this.logger.warn(
        `Send email - calculation not found: ${dto.secret_code}`,
      );
      throw new HttpException(
        {
          success: false,
          message: 'Calculation not found. Please check your secret code.',
        },
        HttpStatus.NOT_FOUND,
      );
    }

    if (!this.calculationsService.hasPdf(calculation)) {
      throw new HttpException(
        {
          success: false,
          message:
            'PDF report is not ready yet. Please try again in a few moments.',
        },
        HTTP_STATUS_TOO_EARLY,
      );
    }

    // Update email if different
    if (calculation.email !== dto.email) {
      await this.calculationsService.updateEmail(calculation.id, dto.email);
    }

    // TODO: Dispatch SendReportEmailJob via Bull queue

    this.logger.log(
      `Email sending scheduled for calculation: ${calculation.id}`,
    );

    const locale = calculation.locale || 'en';
    this.i18n.setLocale(locale);

    return {
      success: true,
      message: this.i18n.trans('api.messages.pdf_will_be_sent'),
      data: {
        calculation_id: Number(calculation.id),
        email: dto.email,
        pdf_url: this.calculationsService.getPdfUrl(calculation),
      },
    };
  }
}
