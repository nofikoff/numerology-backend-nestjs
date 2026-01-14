import { registerAs } from '@nestjs/config';

export enum PaymentGateway {
  STRIPE = 'stripe',
  MONOBANK = 'monobank',
}

export enum PaymentStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REFUNDED = 'refunded',
  CANCELED = 'canceled',
}

export enum PaymentTier {
  STANDARD = 'standard',
  PREMIUM = 'premium',
}

export interface PaymentConfig {
  defaultGateway: PaymentGateway;
  pricing: {
    standard: number;
    premium: number;
    currency: string;
  };
  refund: {
    allowedDays: number;
    partialRefundEnabled: boolean;
  };
  exchangeRates: {
    usdUah: number;
    eurUah: number;
    usdEur: number;
  };
  credentials: {
    stripe: {
      key: string;
      secret: string;
      webhookSecret: string;
      webhookTolerance: number;
    };
    monobank: {
      token: string;
      webhookUrl: string;
      publicKey: string;
      skipSignatureVerification: boolean;
    };
  };
  gateways: {
    monobank: {
      supportedCurrencies: string[];
      preferredCurrency: string;
    };
    stripe: {
      supportedCurrencies: string[];
      preferredCurrency: string;
    };
  };
}

export default registerAs(
  'payment',
  (): PaymentConfig => ({
    defaultGateway:
      (process.env.PAYMENT_GATEWAY as PaymentGateway) ||
      PaymentGateway.MONOBANK,

    pricing: {
      standard: parseInt(process.env.CALCULATION_PRICE_STANDARD || '1900', 10),
      premium: parseInt(process.env.CALCULATION_PRICE_PREMIUM || '4900', 10),
      currency: process.env.PAYMENT_CURRENCY || 'usd',
    },

    refund: {
      allowedDays: parseInt(process.env.PAYMENT_REFUND_DAYS || '30', 10),
      partialRefundEnabled: process.env.PAYMENT_PARTIAL_REFUND !== 'false',
    },

    exchangeRates: {
      usdUah: parseFloat(process.env.EXCHANGE_RATE_USD_UAH || '41.5'),
      eurUah: parseFloat(process.env.EXCHANGE_RATE_EUR_UAH || '44.0'),
      usdEur: parseFloat(process.env.EXCHANGE_RATE_USD_EUR || '0.92'),
    },

    credentials: {
      stripe: {
        key: process.env.STRIPE_KEY || '',
        secret: process.env.STRIPE_SECRET || '',
        webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
        webhookTolerance: parseInt(
          process.env.STRIPE_WEBHOOK_TOLERANCE || '300',
          10,
        ),
      },
      monobank: {
        token: process.env.MONOBANK_TOKEN || '',
        webhookUrl:
          process.env.MONOBANK_WEBHOOK_URL ||
          `${process.env.APP_URL || ''}/api/v1/webhooks/monobank`,
        publicKey: process.env.MONOBANK_PUBLIC_KEY || '',
        skipSignatureVerification:
          process.env.MONOBANK_SKIP_SIGNATURE_VERIFICATION === 'true',
      },
    },

    gateways: {
      monobank: {
        supportedCurrencies: ['uah'],
        preferredCurrency: 'uah',
      },
      stripe: {
        supportedCurrencies: ['usd', 'eur', 'uah'],
        preferredCurrency: 'usd',
      },
    },
  }),
);
