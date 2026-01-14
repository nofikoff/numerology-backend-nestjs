import {
  Controller,
  Get,
  Post,
  Param,
  Req,
  Res,
  HttpStatus,
  HttpException,
  ParseIntPipe,
  Logger,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import type { Queue } from 'bull';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto';
import { QUEUE_NAMES } from '../queue/constants';
import type { PdfGenerationJobData } from '../queue/processors/pdf-generation.processor';

@ApiTags('Payments')
@Controller('api/v1')
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);

  constructor(
    private paymentsService: PaymentsService,
    @InjectQueue(QUEUE_NAMES.PDF_GENERATION) private pdfQueue: Queue<PdfGenerationJobData>,
  ) {}

  @Get('payments/:id/status')
  @ApiOperation({ summary: 'Get payment status' })
  @ApiResponse({ status: 200, description: 'Payment status returned' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async getPaymentStatus(@Param('id', ParseIntPipe) id: number) {
    try {
      const result = await this.paymentsService.getPaymentStatusFull(BigInt(id));

      return {
        success: true,
        data: {
          payment_id: id,
          calculation_id: result.calculationId,
          secret_code: result.secretCode,
          status: result.status,
          is_paid: result.isPaid,
          paid_at: result.paidAt?.toISOString() || null,
          pdf_ready: result.pdfReady,
          pdf_url: result.pdfUrl,
          amount: result.amount,
          currency: result.currency,
          tier: result.tier,
        },
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.error('Failed to get payment status', error);
      throw new HttpException(
        { success: false, message: 'Failed to get payment status' },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('webhooks/:gateway')
  @ApiOperation({ summary: 'Handle payment webhook' })
  @ApiResponse({ status: 200, description: 'Webhook processed' })
  async handleWebhook(
    @Param('gateway') gateway: string,
    @Req() req: RawBodyRequest<Request>,
    @Res() res: Response,
  ) {
    try {
      if (!this.paymentsService.hasGateway(gateway)) {
        this.logger.warn(`Unknown payment gateway: ${gateway}`);
        return res.status(HttpStatus.OK).json({ received: true });
      }

      const rawBody = req.rawBody;
      if (!rawBody) {
        this.logger.error('Raw body not available for webhook');
        return res.status(HttpStatus.OK).json({ received: true });
      }

      const signature = this.getWebhookSignature(req, gateway);

      const result = await this.paymentsService.handleWebhook(gateway, rawBody, signature);

      this.logger.log(`Webhook processed: ${gateway}, type: ${result.type}`);

      if (result.type === 'payment.succeeded' && result.gatewayPaymentId) {
        const payment = await this.paymentsService.findByGatewayPaymentId(
          result.gatewayPaymentId,
          gateway,
        );

        if (payment && payment.status !== 'completed') {
          await this.paymentsService.markAsCompleted(payment.id);
          this.logger.log(`Payment marked as completed: ${payment.id}`);

          const calculation = (payment as typeof payment & { calculation?: { id: bigint; locale: string } }).calculation;
          if (calculation) {
            await this.pdfQueue.add({
              calculationId: Number(calculation.id),
              locale: calculation.locale || 'en',
            });
            this.logger.log(`PDF generation job dispatched for calculation: ${calculation.id}`);
          }
        }
      }

      return res.status(HttpStatus.OK).json({ received: true });
    } catch (error) {
      this.logger.error(`Webhook processing failed for ${gateway}`, error);
      return res.status(HttpStatus.OK).json({ received: true });
    }
  }

  private getWebhookSignature(req: Request, gateway: string): string {
    switch (gateway) {
      case 'stripe':
        return (req.headers['stripe-signature'] as string) || '';
      case 'monobank':
        return (req.headers['x-sign'] as string) || '';
      default:
        return '';
    }
  }
}
