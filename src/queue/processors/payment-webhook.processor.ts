import { Processor, Process, InjectQueue } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job, Queue } from 'bull';
import { QUEUE_NAMES } from '../queue.module';
import { PrismaService } from '../../prisma/prisma.service';
import { CompatibilityCalculatorService } from '../../numerology';
import type { PdfGenerationJobData } from './pdf-generation.processor';
import * as crypto from 'crypto';

export interface PaymentWebhookJobData {
  gateway: string;
  gatewayPaymentId: string;
  metadata: {
    person1_date?: string;
    person2_date?: string;
    email?: string;
    locale?: string;
    tier?: string;
    calculation_id?: string | number;
    payment_id?: string | number;
  };
}

@Processor(QUEUE_NAMES.PAYMENT_WEBHOOK)
export class PaymentWebhookProcessor {
  private readonly logger = new Logger(PaymentWebhookProcessor.name);

  constructor(
    private prisma: PrismaService,
    private calculator: CompatibilityCalculatorService,
    @InjectQueue(QUEUE_NAMES.PDF_GENERATION) private pdfQueue: Queue<PdfGenerationJobData>,
  ) {}

  @Process()
  async handlePaymentWebhook(job: Job<PaymentWebhookJobData>): Promise<void> {
    const { gateway, gatewayPaymentId, metadata } = job.data;

    this.logger.log(`Processing payment webhook: ${gateway}, payment: ${gatewayPaymentId}`);

    try {
      const payment = await this.prisma.payment.findFirst({
        where: { gateway, gatewayPaymentId },
        include: { calculation: true },
      });

      if (!payment) {
        this.logger.warn(`Payment not found: ${gateway}/${gatewayPaymentId}`);
        return;
      }

      if (payment.status === 'completed') {
        this.logger.log(`Payment already completed: ${payment.id}`);
        return;
      }

      await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'completed',
          paidAt: new Date(),
        },
      });

      this.logger.log(`Payment marked as completed: ${payment.id}`);

      let calculation = payment.calculation;

      if (!calculation && metadata.person1_date && metadata.person2_date) {
        calculation = await this.createCalculationFromMetadata(payment.id, metadata);
      }

      if (calculation) {
        await this.pdfQueue.add({
          calculationId: Number(calculation.id),
          locale: calculation.locale || 'en',
        });

        this.logger.log(`PDF generation job dispatched for calculation: ${calculation.id}`);
      }
    } catch (error) {
      this.logger.error(`Payment webhook processing failed: ${gateway}/${gatewayPaymentId}`, error);
      throw error;
    }
  }

  private async createCalculationFromMetadata(
    paymentId: bigint,
    metadata: PaymentWebhookJobData['metadata'],
  ) {
    const { person1_date, person2_date, email, locale, tier } = metadata;

    if (!person1_date || !person2_date) {
      return null;
    }

    const result = this.calculator.calculateCompatibility(person1_date, person2_date);
    const secretCode = crypto.randomBytes(16).toString('hex');

    const calculationType = tier === 'premium' ? 'premium' : tier === 'standard' ? 'standard' : 'free';

    const calculation = await this.prisma.calculation.create({
      data: {
        type: calculationType,
        person1Date: new Date(person1_date),
        person2Date: new Date(person2_date),
        result: result as object,
        email: email || null,
        locale: locale || 'en',
        secretCode,
      },
    });

    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { calculationId: calculation.id },
    });

    this.logger.log(`Calculation created from webhook metadata: ${calculation.id}`);

    return calculation;
  }
}
