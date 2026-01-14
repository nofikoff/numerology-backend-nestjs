import { Processor, Process } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job } from 'bull';
import { QUEUE_NAMES } from '../queue.module';
import { PrismaService } from '../../prisma/prisma.service';
import { MailService } from '../../mail';

export interface EmailJobData {
  calculationId: number;
  email: string;
  locale: string;
}

@Processor(QUEUE_NAMES.EMAIL)
export class EmailProcessor {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(
    private prisma: PrismaService,
    private mailService: MailService,
  ) {}

  @Process()
  async handleSendEmail(job: Job<EmailJobData>): Promise<void> {
    const { calculationId, email, locale } = job.data;

    this.logger.log(`Processing email send for calculation: ${calculationId} to ${email}`);

    try {
      const calculation = await this.prisma.calculation.findUnique({
        where: { id: BigInt(calculationId) },
        include: { payment: true },
      });

      if (!calculation) {
        this.logger.error(`Calculation not found: ${calculationId}`);
        return;
      }

      if (!calculation.pdfPath) {
        this.logger.error(`PDF not ready for calculation: ${calculationId}`);
        throw new Error('PDF file not found');
      }

      await this.mailService.sendNumerologyReport(calculation, email);

      // Send payment receipt if payment completed
      const payment = (calculation as typeof calculation & { payment?: { status: string; id: bigint; amount: number; currency: string; tier: string; paidAt: Date | null } }).payment;
      if (payment && payment.status === 'completed') {
        await this.mailService.sendPaymentReceipt(payment as Parameters<typeof this.mailService.sendPaymentReceipt>[0], email, locale);
      }

      this.logger.log(`Email sent for calculation: ${calculationId}`);
    } catch (error) {
      this.logger.error(`Email sending failed for calculation: ${calculationId}`, error);
      throw error;
    }
  }
}
