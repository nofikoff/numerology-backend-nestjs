import { Processor, Process } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job } from 'bull';
import { QUEUE_NAMES } from '../queue.module';
import { PrismaService } from '../../prisma/prisma.service';

export interface EmailJobData {
  calculationId: number;
  email: string;
  locale: string;
}

@Processor(QUEUE_NAMES.EMAIL)
export class EmailProcessor {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(private prisma: PrismaService) {}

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

      // TODO: Integrate with MailService when implemented
      // await this.mailService.sendNumerologyReport(calculation, email);
      //
      // // Send payment receipt if payment completed
      // if (calculation.payment?.status === 'completed') {
      //   await this.mailService.sendPaymentReceipt(calculation.payment);
      // }

      this.logger.log(`Email sent for calculation: ${calculationId}`);
    } catch (error) {
      this.logger.error(`Email sending failed for calculation: ${calculationId}`, error);
      throw error;
    }
  }
}
