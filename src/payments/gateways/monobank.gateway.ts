import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import type {
  PaymentGateway,
  CheckoutSessionResult,
  WebhookResult,
  RefundResult,
  PaymentStatusResult,
  CreateCheckoutParams,
} from './payment-gateway.interface';

const CURRENCY_CODES: Record<string, number> = {
  uah: 980,
  usd: 840,
  eur: 978,
};

const MONOBANK_STATUSES = {
  CREATED: 'created',
  PROCESSING: 'processing',
  HOLD: 'hold',
  SUCCESS: 'success',
  FAILURE: 'failure',
  REVERSED: 'reversed',
  EXPIRED: 'expired',
} as const;

@Injectable()
export class MonobankGateway implements PaymentGateway {
  private readonly logger = new Logger(MonobankGateway.name);
  private readonly apiToken: string;
  private readonly webhookUrl: string;
  private readonly publicKey: string;
  private readonly skipSignatureVerification: boolean;
  private readonly apiBaseUrl = 'https://api.monobank.ua';

  private cachedPublicKey: string | null = null;
  private publicKeyCacheTime = 0;

  constructor(private configService: ConfigService) {
    this.apiToken = this.configService.get<string>('payment.credentials.monobank.token', '');
    this.webhookUrl = this.configService.get<string>('payment.credentials.monobank.webhookUrl', '');
    this.publicKey = this.configService.get<string>('payment.credentials.monobank.publicKey', '');
    this.skipSignatureVerification = this.configService.get<boolean>(
      'payment.credentials.monobank.skipSignatureVerification',
      false,
    );
  }

  getName(): string {
    return 'monobank';
  }

  async createCheckoutSession(params: CreateCheckoutParams): Promise<CheckoutSessionResult> {
    const { amount, tier, currency, metadata, successUrl, cancelUrl } = params;

    const currencyCode = CURRENCY_CODES[currency.toLowerCase()] || 980;
    const frontendUrl = this.configService.get<string>('app.frontendUrl', '');

    const invoiceData = {
      amount,
      ccy: currencyCode,
      merchantPaymInfo: {
        reference: String(metadata.calculation_id || Date.now()),
        destination: `Numerology Report - ${tier.charAt(0).toUpperCase() + tier.slice(1)}`,
        comment: `Compatibility analysis report - ${tier} tier`,
      },
      redirectUrl: successUrl || frontendUrl,
      webHookUrl: this.webhookUrl,
      validity: 3600,
      paymentType: 'debit',
    };

    const response = await fetch(`${this.apiBaseUrl}/api/merchant/invoice/create`, {
      method: 'POST',
      headers: {
        'X-Token': this.apiToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(invoiceData),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      this.logger.error(`Monobank API error: ${errorBody}`);
      throw new Error(`Monobank API error: ${response.status}`);
    }

    const data = await response.json();

    this.logger.log(`Monobank invoice created: ${data.invoiceId}`);

    return {
      checkoutUrl: data.pageUrl || '',
      gatewayPaymentId: data.invoiceId || '',
      customerId: undefined,
    };
  }

  async handleWebhook(payload: Buffer, signature: string): Promise<WebhookResult> {
    const payloadStr = payload.toString('utf-8');

    if (!this.verifyWebhookSignature(payloadStr, signature)) {
      throw new Error('Webhook signature verification failed');
    }

    const data = JSON.parse(payloadStr);

    this.logger.log(`Monobank webhook received: ${data.status}, invoice: ${data.invoiceId}`);

    switch (data.status) {
      case MONOBANK_STATUSES.SUCCESS:
        return {
          type: 'payment.succeeded',
          gatewayPaymentId: data.invoiceId || '',
          metadata: {
            invoice_id: data.invoiceId,
            amount: String(data.amount || ''),
            reference: data.reference || '',
          },
        };

      case MONOBANK_STATUSES.FAILURE:
      case MONOBANK_STATUSES.EXPIRED:
        return {
          type: 'payment.failed',
          gatewayPaymentId: data.invoiceId || '',
          metadata: { reason: data.failureReason || 'Payment failed' },
        };

      case MONOBANK_STATUSES.REVERSED:
        return {
          type: 'refund.created',
          gatewayPaymentId: data.invoiceId || '',
        };

      default:
        return {
          type: data.status || 'unknown',
          gatewayPaymentId: data.invoiceId || '',
        };
    }
  }

  async refund(
    gatewayPaymentId: string,
    amount?: number,
    reason?: string,
  ): Promise<RefundResult> {
    this.logger.warn('Monobank refund requested but not supported via API', {
      gatewayPaymentId,
      amount,
    });

    return {
      success: false,
      message: 'Monobank API does not support programmatic refunds. Use Monobank dashboard.',
    };
  }

  async getPaymentStatus(gatewayPaymentId: string): Promise<PaymentStatusResult> {
    try {
      const response = await fetch(`${this.apiBaseUrl}/api/merchant/invoice/status`, {
        method: 'POST',
        headers: {
          'X-Token': this.apiToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ invoiceId: gatewayPaymentId }),
      });

      if (!response.ok) {
        throw new Error(`Monobank API error: ${response.status}`);
      }

      const data = await response.json();

      return {
        status: data.status || 'unknown',
        isPaid: data.status === MONOBANK_STATUSES.SUCCESS,
        paidAt: data.status === MONOBANK_STATUSES.SUCCESS ? new Date() : undefined,
      };
    } catch (error) {
      this.logger.error('Monobank payment status retrieval failed', error);
      return {
        status: 'unknown',
        isPaid: false,
      };
    }
  }

  private verifyWebhookSignature(payload: string, signature: string | null): boolean {
    if (this.skipSignatureVerification) {
      this.logger.warn('Monobank webhook signature verification DISABLED via config');
      return true;
    }

    const env = this.configService.get<string>('app.env', 'production');
    if (!signature && env === 'local') {
      this.logger.warn('Webhook signature verification skipped in local environment');
      return true;
    }

    if (!signature) {
      this.logger.error('Monobank webhook signature missing');
      return false;
    }

    try {
      const pubKey = this.getPublicKeySync();
      if (!pubKey) {
        this.logger.error('Monobank public key is empty');
        return false;
      }

      const signatureBuffer = Buffer.from(signature, 'base64');
      const verify = crypto.createVerify('SHA256');
      verify.update(payload);
      verify.end();

      const verified = verify.verify(pubKey, signatureBuffer);

      if (verified) {
        this.logger.log('Monobank webhook signature verified successfully');
      } else {
        this.logger.error('Monobank webhook signature verification failed');
      }

      return verified;
    } catch (error) {
      this.logger.error('Monobank webhook signature verification error', error);
      return false;
    }
  }

  private getPublicKeySync(): string {
    if (this.publicKey) {
      if (!this.publicKey.startsWith('-----BEGIN')) {
        return Buffer.from(this.publicKey, 'base64').toString('utf-8');
      }
      return this.publicKey;
    }

    if (this.cachedPublicKey && Date.now() - this.publicKeyCacheTime < 3600000) {
      return this.cachedPublicKey;
    }

    this.logger.warn('No public key configured, signature verification will fail');
    return '';
  }

  async fetchAndCachePublicKey(): Promise<string> {
    try {
      const response = await fetch(`${this.apiBaseUrl}/api/merchant/pubkey`, {
        headers: { 'X-Token': this.apiToken },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch public key: ${response.status}`);
      }

      const data = await response.json();
      let key = data.key || '';

      if (key && !key.startsWith('-----BEGIN')) {
        key = Buffer.from(key, 'base64').toString('utf-8');
      }

      this.cachedPublicKey = key;
      this.publicKeyCacheTime = Date.now();

      this.logger.log('Monobank public key fetched and cached');
      return key;
    } catch (error) {
      this.logger.error('Failed to fetch Monobank public key', error);
      throw error;
    }
  }
}
