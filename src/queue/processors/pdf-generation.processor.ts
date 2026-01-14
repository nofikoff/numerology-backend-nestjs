import { Processor, Process } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job } from 'bull';
import { QUEUE_NAMES } from '../queue.module';
import { PrismaService } from '../../prisma/prisma.service';
import { PdfService } from '../../pdf';

export interface PdfGenerationJobData {
  calculationId: number;
  locale: string;
}

@Processor(QUEUE_NAMES.PDF_GENERATION)
export class PdfGenerationProcessor {
  private readonly logger = new Logger(PdfGenerationProcessor.name);

  constructor(
    private prisma: PrismaService,
    private pdfService: PdfService,
  ) {}

  @Process()
  async handlePdfGeneration(job: Job<PdfGenerationJobData>): Promise<void> {
    const { calculationId, locale } = job.data;

    this.logger.log(`Processing PDF generation for calculation: ${calculationId}`);

    try {
      const calculation = await this.prisma.calculation.findUnique({
        where: { id: BigInt(calculationId) },
      });

      if (!calculation) {
        this.logger.error(`Calculation not found: ${calculationId}`);
        return;
      }

      const pdfPath = await this.pdfService.generateReport(calculation);

      await this.prisma.calculation.update({
        where: { id: calculation.id },
        data: { pdfPath },
      });

      this.logger.log(`PDF generation completed for calculation: ${calculationId}, path: ${pdfPath}`);
    } catch (error) {
      this.logger.error(`PDF generation failed for calculation: ${calculationId}`, error);
      throw error;
    }
  }
}
