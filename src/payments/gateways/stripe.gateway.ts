import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import type {
  PaymentGateway,
  CheckoutSessionResult,
  WebhookResult,
  RefundResult,
  PaymentStatusResult,
  CreateCheckoutParams,
} from './payment-gateway.interface';

@Injectable()
export class StripeGateway implements PaymentGateway {
  private readonly logger = new Logger(StripeGateway.name);
  private readonly stripe: Stripe;
  private readonly webhookSecret: string;

  constructor(private configService: ConfigService) {
    const secretKey = this.configService.get<string>('payment.credentials.stripe.secret', '');
    this.webhookSecret = this.configService.get<string>('payment.credentials.stripe.webhookSecret', '');

    this.stripe = new Stripe(secretKey);
  }

  getName(): string {
    return 'stripe';
  }

  async createCheckoutSession(params: CreateCheckoutParams): Promise<CheckoutSessionResult> {
    const { amount, tier, currency, metadata, successUrl, cancelUrl } = params;

    const session = await this.stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: currency.toLowerCase(),
            product_data: {
              name: `Numerology Report - ${tier.charAt(0).toUpperCase() + tier.slice(1)}`,
            },
            unit_amount: amount,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: successUrl || `${this.configService.get('app.frontendUrl')}/success`,
      cancel_url: cancelUrl || `${this.configService.get('app.frontendUrl')}/cancel`,
      metadata: Object.fromEntries(
        Object.entries(metadata).map(([k, v]) => [k, String(v)])
      ),
    });

    this.logger.log(`Stripe checkout session created: ${session.id}`);

    return {
      checkoutUrl: session.url || '',
      gatewayPaymentId: session.id,
      customerId: session.customer as string | undefined,
    };
  }

  async handleWebhook(payload: Buffer, signature: string): Promise<WebhookResult> {
    const event = this.stripe.webhooks.constructEvent(
      payload,
      signature,
      this.webhookSecret,
    );

    this.logger.log(`Stripe webhook received: ${event.type}`);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      return {
        type: 'payment.succeeded',
        gatewayPaymentId: session.id,
        metadata: session.metadata as Record<string, string>,
      };
    }

    return {
      type: event.type,
      gatewayPaymentId: '',
    };
  }

  async refund(
    gatewayPaymentId: string,
    amount?: number,
    reason?: string,
  ): Promise<RefundResult> {
    try {
      const session = await this.stripe.checkout.sessions.retrieve(gatewayPaymentId);
      const paymentIntentId = session.payment_intent as string;

      const refund = await this.stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount,
        reason: reason as Stripe.RefundCreateParams.Reason,
      });

      return {
        success: true,
        refundId: refund.id,
        status: refund.status || 'succeeded',
      };
    } catch (error) {
      this.logger.error('Stripe refund failed', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Refund failed',
      };
    }
  }

  async getPaymentStatus(gatewayPaymentId: string): Promise<PaymentStatusResult> {
    const session = await this.stripe.checkout.sessions.retrieve(gatewayPaymentId);

    return {
      status: session.payment_status || 'unknown',
      isPaid: session.payment_status === 'paid',
      paidAt: session.payment_status === 'paid' ? new Date() : undefined,
    };
  }
}
