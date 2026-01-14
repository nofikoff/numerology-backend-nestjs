import type { I18nService } from '../../i18n';

interface ReportEmailData {
  locale: string;
  type: string;
  calculationId: number;
  secretCode: string;
  pdfUrl: string;
  i18n: I18nService;
}

interface PaymentReceiptEmailData {
  locale: string;
  receiptNumber: string;
  amount: number;
  currency: string;
  tier: string;
  paidAt: Date;
  i18n: I18nService;
}

const escapeHtml = (text: string): string => {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

const getBaseStyles = (): string => `
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    line-height: 1.6;
    color: #333;
    max-width: 600px;
    margin: 0 auto;
    padding: 20px;
  }
  .header {
    text-align: center;
    padding: 30px 0;
    border-bottom: 2px solid #6366f1;
  }
  .header h1 {
    color: #6366f1;
    margin: 0;
  }
  .content {
    padding: 30px 0;
  }
  .button {
    display: inline-block;
    background: #6366f1;
    color: #fff !important;
    padding: 12px 30px;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 600;
    margin: 20px 0;
  }
  .footer {
    text-align: center;
    padding: 20px 0;
    border-top: 1px solid #e5e7eb;
    color: #6b7280;
    font-size: 12px;
  }
  .info-box {
    background: #f3f4f6;
    padding: 15px;
    border-radius: 8px;
    margin: 20px 0;
  }
  .info-row {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    border-bottom: 1px solid #e5e7eb;
  }
  .info-row:last-child { border-bottom: none; }
`;

export const renderReportEmail = (data: ReportEmailData): string => {
  const greeting = data.i18n.trans('mail.greeting');
  const reportReady = data.i18n.trans('mail.report_ready_body');
  const downloadButton = data.i18n.trans('mail.download_button');
  const thanks = data.i18n.trans('mail.thanks');

  return `
<!DOCTYPE html>
<html lang="${data.locale}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${getBaseStyles()}</style>
</head>
<body>
  <div class="header">
    <h1>Numerology Compatibility</h1>
  </div>
  <div class="content">
    <p>${escapeHtml(greeting)}</p>
    <p>${escapeHtml(reportReady)}</p>

    <div style="text-align: center;">
      <a href="${escapeHtml(data.pdfUrl)}" class="button">${escapeHtml(downloadButton)}</a>
    </div>

    <p>${escapeHtml(thanks)}</p>
  </div>
  <div class="footer">
    <p>&copy; Numerology Compatibility</p>
  </div>
</body>
</html>
`;
};

export const renderPaymentReceiptEmail = (data: PaymentReceiptEmailData): string => {
  const greeting = data.i18n.trans('payment_receipt.greeting');
  const thankYou = data.i18n.trans('payment_receipt.thank_you');
  const receiptLabel = data.i18n.trans('payment_receipt.receipt_number');
  const amountLabel = data.i18n.trans('payment_receipt.amount');
  const dateLabel = data.i18n.trans('payment_receipt.date');
  const tierLabel = data.i18n.trans('payment_receipt.tier');

  const formattedAmount = `${(data.amount / 100).toFixed(2)} ${data.currency.toUpperCase()}`;
  const formattedDate = data.paidAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return `
<!DOCTYPE html>
<html lang="${data.locale}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>${getBaseStyles()}</style>
</head>
<body>
  <div class="header">
    <h1>Payment Receipt</h1>
  </div>
  <div class="content">
    <p>${escapeHtml(greeting)}</p>
    <p>${escapeHtml(thankYou)}</p>

    <div class="info-box">
      <div class="info-row">
        <span><strong>${escapeHtml(receiptLabel)}</strong></span>
        <span>${escapeHtml(data.receiptNumber)}</span>
      </div>
      <div class="info-row">
        <span><strong>${escapeHtml(tierLabel)}</strong></span>
        <span>${escapeHtml(data.tier.charAt(0).toUpperCase() + data.tier.slice(1))}</span>
      </div>
      <div class="info-row">
        <span><strong>${escapeHtml(amountLabel)}</strong></span>
        <span>${escapeHtml(formattedAmount)}</span>
      </div>
      <div class="info-row">
        <span><strong>${escapeHtml(dateLabel)}</strong></span>
        <span>${escapeHtml(formattedDate)}</span>
      </div>
    </div>
  </div>
  <div class="footer">
    <p>&copy; Numerology Compatibility</p>
  </div>
</body>
</html>
`;
};
