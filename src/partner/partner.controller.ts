import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import * as crypto from 'crypto';
import { ApiKeyGuard } from '../api-keys';
import { PartnerCalculateDto } from './dto';
import { PrismaService } from '../prisma/prisma.service';
import { CompatibilityCalculatorService } from '../numerology';
import { I18nService } from '../i18n';
import type { ApiKey } from '../../generated/prisma';

interface RequestWithApiKey extends Request {
  apiKey: ApiKey;
}

@ApiTags('Partner API')
@ApiHeader({ name: 'X-API-Key', description: 'API Key for partner authentication' })
@Controller('api/partner')
@UseGuards(ApiKeyGuard)
export class PartnerController {
  private readonly logger = new Logger(PartnerController.name);

  constructor(
    private prisma: PrismaService,
    private calculator: CompatibilityCalculatorService,
    private i18n: I18nService,
  ) {}

  @Post('calculate')
  @ApiOperation({ summary: 'Calculate numerology compatibility (Partner API)' })
  @ApiResponse({ status: 200, description: 'Calculation completed' })
  @ApiResponse({ status: 401, description: 'Invalid API key' })
  async calculate(@Body() dto: PartnerCalculateDto, @Req() req: RequestWithApiKey) {
    const locale = dto.locale || 'en';
    this.i18n.setLocale(locale);

    const result = this.calculator.calculateCompatibility(dto.person1_date, dto.person2_date);
    const secretCode = crypto.randomBytes(16).toString('hex');

    const calculation = await this.prisma.calculation.create({
      data: {
        type: 'partner',
        person1Date: new Date(dto.person1_date),
        person2Date: new Date(dto.person2_date),
        result: result as object,
        locale,
        secretCode,
        apiKeyId: req.apiKey.id,
      },
    });

    this.logger.log(`Partner calculation created: ${calculation.id}, api_key: ${req.apiKey.name}`);

    const remainingRequests = await this.getRemainingRequests(req.apiKey);

    return {
      success: true,
      message: this.i18n.trans('api.messages.calculation_completed'),
      data: {
        calculation_id: Number(calculation.id),
        type: 'partner',
        person1_date: dto.person1_date,
        person2_date: dto.person2_date,
        composite1: result.composite1,
        composite2: result.composite2,
        composite3: result.composite3,
        composite4: result.composite4,
        composites_count: 4,
        positions_per_composite: 12,
        locale,
      },
      meta: {
        api_key: req.apiKey.name,
        requests_remaining: remainingRequests,
      },
    };
  }

  @Get('usage')
  @ApiOperation({ summary: 'Get API key usage statistics' })
  @ApiResponse({ status: 200, description: 'Usage statistics returned' })
  @ApiResponse({ status: 401, description: 'Invalid API key' })
  async usage(@Req() req: RequestWithApiKey) {
    const apiKey = req.apiKey;
    const dailyLimit = this.getDailyLimit(apiKey);
    const usedToday = await this.getUsedToday(apiKey);
    const remaining = Math.max(0, dailyLimit - usedToday);

    return {
      success: true,
      data: {
        api_key_name: apiKey.name,
        daily_limit: dailyLimit,
        used_today: usedToday,
        remaining_today: remaining,
        expires_at: apiKey.expiresAt?.toISOString() || null,
        is_active: apiKey.isActive,
      },
    };
  }

  private getDailyLimit(apiKey: ApiKey): number {
    const permissions = apiKey.permissions as { daily_limit?: number } | null;
    return permissions?.daily_limit || 100;
  }

  private async getUsedToday(apiKey: ApiKey): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const count = await this.prisma.calculation.count({
      where: {
        apiKeyId: apiKey.id,
        createdAt: { gte: today },
      },
    });

    return count;
  }

  private async getRemainingRequests(apiKey: ApiKey): Promise<number> {
    const dailyLimit = this.getDailyLimit(apiKey);
    const usedToday = await this.getUsedToday(apiKey);
    return Math.max(0, dailyLimit - usedToday);
  }
}
