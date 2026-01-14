import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as puppeteer from 'puppeteer-core';
import * as fs from 'fs';
import * as path from 'path';
import { CompatibilityCalculatorService } from '../numerology';
import type { CompatibilityResult } from '../numerology/interfaces/numerology.interfaces';
import { I18nService } from '../i18n';
import type { Calculation } from '../../generated/prisma';
import { renderFreeTemplate, renderStandardTemplate, renderPremiumTemplate } from './templates';

export interface CompositeData {
  label: string;
  subtitle: string;
  positions: Array<{
    index: number;
    number: number;
    title: string;
    description: string;
    isReversed: boolean;
  }>;
}

@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);
  private readonly storagePath: string;
  private readonly chromiumPath: string;

  constructor(
    private configService: ConfigService,
    private calculator: CompatibilityCalculatorService,
    private i18n: I18nService,
  ) {
    this.storagePath = this.configService.get<string>('app.storagePath', 'storage');
    this.chromiumPath = this.configService.get<string>(
      'app.chromiumPath',
      '/usr/bin/chromium-browser',
    );
  }

  async generateReport(calculation: Calculation): Promise<string> {
    const locale = calculation.locale || 'en';
    this.i18n.setLocale(locale);

    try {
      const html = this.renderHtml(calculation);

      // Cache HTML
      const htmlPath = this.getHtmlPath(calculation);
      this.ensureDirectoryExists(path.dirname(htmlPath));
      fs.writeFileSync(htmlPath, html);

      // Generate PDF
      const pdfPath = this.getPdfPath(calculation);
      this.ensureDirectoryExists(path.dirname(pdfPath));

      await this.htmlToPdf(html, pdfPath);

      const relativePath = `pdfs/${path.basename(pdfPath)}`;

      this.logger.log(`PDF generated for calculation: ${calculation.id}, path: ${relativePath}`);

      return relativePath;
    } catch (error) {
      this.logger.error(`PDF generation failed for calculation: ${calculation.id}`, error);
      throw new Error(`Failed to generate PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  renderHtml(calculation: Calculation): string {
    const locale = calculation.locale || 'en';
    this.i18n.setLocale(locale);

    const result = (calculation.result || {}) as unknown as CompatibilityResult;
    const composites = this.formatComposites(result, calculation.type);
    const isIdealCouple = this.calculator.isIdealCouple(result);

    const data = {
      locale,
      type: calculation.type,
      person1Date: this.formatDate(calculation.person1Date),
      person2Date: this.formatDate(calculation.person2Date),
      composites,
      generatedAt: this.formatDateTime(new Date()),
      calculationId: Number(calculation.id),
      isIdealCouple,
      aiConclusion: '',
      i18n: this.i18n,
    };

    switch (calculation.type) {
      case 'premium':
      case 'partner':
        return renderPremiumTemplate(data);
      case 'standard':
        return renderStandardTemplate(data);
      default:
        return renderFreeTemplate(data);
    }
  }

  private formatComposites(result: CompatibilityResult, type: string): Record<string, CompositeData> {
    const positionCount = this.getPositionCount(type);
    const compositeKeys = ['composite1', 'composite2', 'composite3', 'composite4'] as const;
    const composites: Record<string, CompositeData> = {};

    for (const key of compositeKeys) {
      const compositeData = result[key];
      if (!compositeData) continue;

      const positions: CompositeData['positions'] = [];

      for (let index = 1; index <= positionCount; index++) {
        const item = compositeData[index];
        if (!item) continue;

        positions.push({
          index,
          number: item.number,
          title: this.calculator.getPositionTitle(index),
          description: this.calculator.getNumberDescription(index, item.number, item.isReversed || false),
          isReversed: item.isReversed || false,
        });
      }

      composites[key] = {
        label: this.i18n.trans(`pdf.labels.${key}`),
        subtitle: this.i18n.trans(`pdf.subtitles.${key}`),
        positions,
      };
    }

    return composites;
  }

  private getPositionCount(type: string): number {
    switch (type) {
      case 'premium':
      case 'partner':
        return 12;
      case 'standard':
        return 7;
      default:
        return 3;
    }
  }

  private async htmlToPdf(html: string, outputPath: string): Promise<void> {
    const browser = await puppeteer.launch({
      executablePath: this.chromiumPath,
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });

    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });

      await page.pdf({
        path: outputPath,
        format: 'A4',
        margin: { top: '25mm', right: '0', bottom: '25mm', left: '0' },
        printBackground: true,
      });
    } finally {
      await browser.close();
    }
  }

  private getPdfPath(calculation: Calculation): string {
    const timestamp = this.formatTimestamp(new Date());
    const filename = `numerology-report-${calculation.type}-${calculation.id}-${timestamp}.pdf`;
    return path.join(this.storagePath, 'app', 'pdfs', filename);
  }

  private getHtmlPath(calculation: Calculation): string {
    return path.join(this.storagePath, 'app', 'html', `calculation-${calculation.id}.html`);
  }

  private ensureDirectoryExists(dir: string): void {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  private formatDate(date: Date): string {
    return date.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  }

  private formatDateTime(date: Date): string {
    return date.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  private formatTimestamp(date: Date): string {
    return date.toISOString().replace(/[-:T]/g, '').slice(0, 14);
  }

  async deleteReport(pdfPath: string): Promise<boolean> {
    try {
      const fullPath = path.join(this.storagePath, 'app', pdfPath);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        this.logger.log(`PDF deleted: ${pdfPath}`);
        return true;
      }
      return false;
    } catch (error) {
      this.logger.error(`PDF deletion failed: ${pdfPath}`, error);
      return false;
    }
  }
}
