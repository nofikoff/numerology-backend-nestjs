import type { I18nService } from '../../i18n';

interface CompositeData {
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

interface TemplateData {
  locale: string;
  type: string;
  person1Date: string;
  person2Date: string;
  composites: Record<string, CompositeData>;
  generatedAt: string;
  calculationId: number;
  isIdealCouple: boolean;
  aiConclusion: string;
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

const getLayoutStyles = (): string => `
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  body {
    font-family: 'Noto Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 10pt;
    line-height: 1.5;
    color: #1e293b;
    padding: 25mm 20mm;
    background: #fff;
  }

  .header {
    text-align: center;
    margin-bottom: 30px;
    padding-bottom: 20px;
    border-bottom: 2px solid #e2e8f0;
  }

  .header h1 {
    font-size: 25pt;
    font-weight: 700;
    color: #6366f1;
    margin-bottom: 8px;
  }

  .header .subtitle {
    font-size: 11pt;
    color: #64748b;
    margin-bottom: 15px;
  }

  .tier-badge {
    display: inline-block;
    padding: 4px 16px;
    border-radius: 20px;
    font-size: 9pt;
    font-weight: 600;
    text-transform: uppercase;
  }

  .tier-badge.free { background: #dcfce7; color: #166534; }
  .tier-badge.standard { background: #dbeafe; color: #1e40af; }
  .tier-badge.premium { background: #fef3c7; color: #92400e; }

  .info-box {
    background: #f1f5f9;
    border-radius: 8px;
    padding: 20px;
    margin-bottom: 25px;
  }

  .info-row {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    border-bottom: 1px solid #e2e8f0;
  }

  .info-row:last-child { border-bottom: none; }
  .info-row .label { font-weight: 600; color: #64748b; }
  .info-row .value { font-weight: 500; color: #1e293b; }

  .composite-section {
    margin-bottom: 30px;
    page-break-inside: avoid;
  }

  .composite-title {
    background: #1e293b;
    color: #fff;
    padding: 12px 20px;
    font-size: 14pt;
    font-weight: 700;
    border-radius: 8px 8px 0 0;
  }

  .composite-subtitle {
    background: #f1f5f9;
    padding: 10px 20px;
    font-size: 9pt;
    color: #64748b;
    border-bottom: 1px solid #e2e8f0;
  }

  .position {
    margin-bottom: 15px;
    page-break-inside: avoid;
  }

  .position-header {
    background: #6366f1;
    color: #fff;
    padding: 10px 15px;
    font-size: 11pt;
    font-weight: 600;
    border-radius: 6px 6px 0 0;
  }

  .position-body {
    border: 1px solid #e2e8f0;
    border-top: none;
    border-radius: 0 0 6px 6px;
    padding: 15px;
  }

  .position-description {
    font-size: 10pt;
    line-height: 1.6;
    text-align: justify;
    color: #334155;
  }

  .insight-box {
    background: #fef3c7;
    border-left: 4px solid #f59e0b;
    padding: 12px 15px;
    margin-top: 12px;
    border-radius: 0 6px 6px 0;
  }

  .insight-box .label {
    font-size: 8pt;
    font-weight: 700;
    color: #92400e;
    margin-bottom: 5px;
  }

  .upgrade-box {
    background: #fef3c7;
    border: 2px solid #fbbf24;
    border-radius: 8px;
    padding: 20px;
    margin: 25px 0;
    text-align: center;
  }

  .upgrade-box h3 {
    font-size: 13pt;
    color: #92400e;
    margin-bottom: 10px;
  }

  .summary-box {
    background: #dcfce7;
    border: 2px solid #22c55e;
    border-radius: 8px;
    padding: 20px;
    margin: 25px 0;
    page-break-before: always;
  }

  .summary-box h3 {
    font-size: 13pt;
    color: #166534;
    margin-bottom: 10px;
  }

  .compatibility-result {
    text-align: center;
    padding: 30px;
    margin: 20px 0;
    border-radius: 12px;
  }

  .compatibility-result.ideal {
    background: #dcfce7;
    border: 2px solid #22c55e;
  }

  .compatibility-result.unsuitable {
    background: #fef3c7;
    border: 2px solid #fbbf24;
  }

  .compatibility-result .icon {
    font-size: 36pt;
    margin-bottom: 15px;
  }

  .compatibility-result .message {
    font-size: 14pt;
    font-weight: 700;
    color: #1e293b;
  }

  .footer {
    margin-top: 40px;
    padding-top: 20px;
    border-top: 1px solid #e2e8f0;
    text-align: center;
    font-size: 8pt;
    color: #94a3b8;
  }
`;

const renderLayout = (content: string, data: TemplateData): string => `
<!DOCTYPE html>
<html lang="${data.locale}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Numerology Compatibility Report</title>
  <style>${getLayoutStyles()}</style>
</head>
<body>
  ${content}
  <div class="footer">
    <p>Generated: ${escapeHtml(data.generatedAt)} | ID: ${data.calculationId}</p>
    <p>© Numerology Compatibility</p>
  </div>
</body>
</html>
`;

const renderHeader = (data: TemplateData, titleKey: string, tierClass: string): string => `
<div class="header">
  <h1>${escapeHtml(data.i18n.trans('pdf.title'))}</h1>
  <p class="subtitle">${escapeHtml(data.i18n.trans('pdf.subtitle'))}</p>
  <span class="tier-badge ${tierClass}">${escapeHtml(data.i18n.trans(titleKey))}</span>
</div>
<div class="info-box">
  <div class="info-row">
    <span class="label">${escapeHtml(data.i18n.trans('pdf.person1_date'))}</span>
    <span class="value">${escapeHtml(data.person1Date)}</span>
  </div>
  <div class="info-row">
    <span class="label">${escapeHtml(data.i18n.trans('pdf.person2_date'))}</span>
    <span class="value">${escapeHtml(data.person2Date)}</span>
  </div>
</div>
`;

const renderComposites = (data: TemplateData, showInsights: boolean): string => {
  let html = '';

  for (const [key, composite] of Object.entries(data.composites)) {
    html += `
    <div class="composite-section">
      <h3 class="composite-title">${escapeHtml(composite.label)}</h3>
      <p class="composite-subtitle">${escapeHtml(composite.subtitle)}</p>
      ${composite.positions.map(pos => `
        <div class="position">
          <div class="position-header">
            ${escapeHtml(data.i18n.trans('pdf.position'))} ${pos.index}: ${escapeHtml(pos.title)}
          </div>
          <div class="position-body">
            <div class="position-description">${escapeHtml(pos.description)}</div>
            ${showInsights && pos.index >= 10 ? `
              <div class="insight-box">
                <div class="label">INSIGHT</div>
                <p>${escapeHtml(data.i18n.trans('pdf.premium_insight'))}</p>
              </div>
            ` : ''}
          </div>
        </div>
      `).join('')}
    </div>
    `;
  }

  return html;
};

export const renderFreeTemplate = (data: TemplateData): string => {
  const resultClass = data.isIdealCouple ? 'ideal' : 'unsuitable';
  const icon = data.isIdealCouple ? '✅' : '⚠️';
  const message = data.i18n.trans(data.isIdealCouple ? 'pdf.result.ideal' : 'pdf.result.unsuitable');

  const content = `
    ${renderHeader(data, 'pdf.tier.free', 'free')}

    <div class="compatibility-result ${resultClass}">
      <div class="icon">${icon}</div>
      <div class="message">${escapeHtml(message)}</div>
    </div>

    <div class="upgrade-box">
      <h3>${escapeHtml(data.i18n.trans('pdf.upgrade.title'))}</h3>
      <p>${escapeHtml(data.i18n.trans('pdf.upgrade.description'))}</p>
    </div>
  `;

  return renderLayout(content, data);
};

export const renderStandardTemplate = (data: TemplateData): string => {
  const content = `
    ${renderHeader(data, 'pdf.tier.standard', 'standard')}

    ${data.aiConclusion ? `
      <div class="summary-box">
        <h3>${escapeHtml(data.i18n.trans('pdf.ai_conclusion'))}</h3>
        <p>${escapeHtml(data.aiConclusion)}</p>
      </div>
    ` : ''}

    ${renderComposites(data, false)}

    <div class="upgrade-box">
      <h3>${escapeHtml(data.i18n.trans('pdf.upgrade.premium_title'))}</h3>
      <p>${escapeHtml(data.i18n.trans('pdf.upgrade.premium_description'))}</p>
    </div>
  `;

  return renderLayout(content, data);
};

export const renderPremiumTemplate = (data: TemplateData): string => {
  const content = `
    ${renderHeader(data, 'pdf.tier.premium', 'premium')}

    ${data.aiConclusion ? `
      <div class="summary-box">
        <h3>${escapeHtml(data.i18n.trans('pdf.ai_conclusion'))}</h3>
        <p>${escapeHtml(data.aiConclusion)}</p>
      </div>
    ` : ''}

    ${renderComposites(data, true)}
  `;

  return renderLayout(content, data);
};
