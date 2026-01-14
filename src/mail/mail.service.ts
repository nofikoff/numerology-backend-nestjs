import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import * as fs from 'fs';
import { I18nService } from '../i18n';
import type { Calculation, Payment } from '../../generated/prisma';
import { renderReportEmail, renderPaymentReceiptEmail } from './templates';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly fromAddress: string;
  private readonly fromName: string;

  constructor(
    private configService: ConfigService,
    private i18n: I18nService,
  ) {
    this.fromAddress = this.configService.get<string>('MAIL_FROM_ADDRESS', 'noreply@example.com');
    this.fromName = this.configService.get<string>('MAIL_FROM_NAME', 'Numerology');

    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('MAIL_HOST', 'localhost'),
      port: this.configService.get<number>('MAIL_PORT', 587),
      secure: this.configService.get<boolean>('MAIL_SECURE', false),
      auth: {
        user: this.configService.get<string>('MAIL_USERNAME', ''),
        pass: this.configService.get<string>('MAIL_PASSWORD', ''),
      },
    });
  }

  async sendNumerologyReport(calculation: Calculation, email: string): Promise<void> {
    const locale = calculation.locale || 'en';
    this.i18n.setLocale(locale);

    const subject = this.i18n.trans('mail.report_ready_subject');
    const html = renderReportEmail({
      locale,
      type: calculation.type,
      calculationId: Number(calculation.id),
      secretCode: calculation.secretCode || '',
      pdfUrl: this.getPdfUrl(calculation),
      i18n: this.i18n,
    });

    const attachments = [];
    if (calculation.pdfPath && fs.existsSync(calculation.pdfPath)) {
      attachments.push({
        filename: this.i18n.trans('mail.attachment_filename') || 'numerology-report.pdf',
        path: calculation.pdfPath,
        contentType: 'application/pdf',
      });
    }

    await this.sendMail({
      to: email,
      subject,
      html,
      attachments,
    });

    this.logger.log(`Report email sent for calculation: ${calculation.id} to ${email}`);
  }

  async sendPaymentReceipt(payment: Payment, email: string, locale: string = 'en'): Promise<void> {
    this.i18n.setLocale(locale);

    const receiptNumber = `RCP-${String(payment.id).padStart(6, '0')}`;
    const projectName = this.configService.get<string>('numerology.project.name', 'Numerology');
    const subject = `${this.i18n.trans('payment_receipt.subject')} #${receiptNumber} - ${projectName}`;

    const html = renderPaymentReceiptEmail({
      locale,
      receiptNumber,
      amount: payment.amount,
      currency: payment.currency,
      tier: payment.tier,
      paidAt: payment.paidAt || new Date(),
      i18n: this.i18n,
    });

    await this.sendMail({
      to: email,
      subject,
      html,
    });

    this.logger.log(`Payment receipt sent for payment: ${payment.id} to ${email}`);
  }

  private async sendMail(options: {
    to: string;
    subject: string;
    html: string;
    attachments?: Array<{
      filename: string;
      path: string;
      contentType: string;
    }>;
  }): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: `"${this.fromName}" <${this.fromAddress}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        attachments: options.attachments,
      });
    } catch (error) {
      this.logger.error(`Failed to send email to ${options.to}`, error);
      throw error;
    }
  }

  private getPdfUrl(calculation: Calculation): string {
    const appUrl = this.configService.get<string>('app.url', 'http://localhost:3000');
    return `${appUrl}/api/v1/calculations/${calculation.secretCode}/pdf`;
  }
}
