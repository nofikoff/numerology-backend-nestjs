import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { StripeGateway } from './gateways/stripe.gateway';
import { MonobankGateway } from './gateways/monobank.gateway';
import type { PaymentGateway, WebhookResult } from './gateways/payment-gateway.interface';
import type { Payment } from '../../generated/prisma';

export interface CreatePaymentParams {
  calculationId: bigint;
  tier: 'standard' | 'premium';
  gateway: string;
  locale: string;
  successUrl?: string;
  cancelUrl?: string;
}

export interface CreatePaymentResult {
  payment: Payment;
  checkoutUrl: string;
}

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);
  private readonly gateways: Map<string, PaymentGateway> = new Map();
  private readonly defaultGateway: string;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private stripeGateway: StripeGateway,
    private monobankGateway: MonobankGateway,
  ) {
    this.defaultGateway = this.configService.get<string>('payment.defaultGateway', 'monobank');
    this.registerGateways();
  }

  private registerGateways(): void {
    const stripeSecret = this.configService.get<string>('payment.credentials.stripe.secret');
    if (stripeSecret) {
      this.gateways.set('stripe', this.stripeGateway);
    }

    const monobankToken = this.configService.get<string>('payment.credentials.monobank.token');
    if (monobankToken) {
      this.gateways.set('monobank', this.monobankGateway);
    }
  }

  getGateway(name?: string): PaymentGateway {
    const gatewayName = name || this.defaultGateway;
    const gateway = this.gateways.get(gatewayName);

    if (!gateway) {
      throw new Error(`Payment gateway '${gatewayName}' is not registered`);
    }

    return gateway;
  }

  hasGateway(name: string): boolean {
    return this.gateways.has(name);
  }

  getAvailableGateways(): string[] {
    return Array.from(this.gateways.keys());
  }

  async createPayment(params: CreatePaymentParams): Promise<CreatePaymentResult> {
    const { calculationId, tier, gateway: gatewayName, locale, successUrl, cancelUrl } = params;

    const gateway = this.getGateway(gatewayName);
    const priceConfig = this.configService.get<Record<string, { price: number; currency: string }>>(
      'payment.prices',
    );

    const tierConfig = priceConfig?.[tier];
    if (!tierConfig) {
      throw new Error(`Unknown tier: ${tier}`);
    }

    const payment = await this.prisma.payment.create({
      data: {
        calculationId,
        gateway: gateway.getName(),
        amount: tierConfig.price,
        currency: tierConfig.currency,
        tier,
        status: 'pending',
      },
    });

    const frontendUrl = this.configService.get<string>('app.frontendUrl', '');
    const checkoutResult = await gateway.createCheckoutSession({
      amount: tierConfig.price,
      tier,
      currency: tierConfig.currency,
      metadata: {
        calculation_id: Number(calculationId),
        payment_id: Number(payment.id),
        locale,
      },
      successUrl: successUrl || `${frontendUrl}/success?payment_id=${payment.id}`,
      cancelUrl: cancelUrl || `${frontendUrl}/cancel?payment_id=${payment.id}`,
    });

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        gatewayPaymentId: checkoutResult.gatewayPaymentId,
        gatewayCustomerId: checkoutResult.customerId,
      },
    });

    this.logger.log(`Payment created: ${payment.id}, gateway: ${gateway.getName()}`);

    return {
      payment: { ...payment, gatewayPaymentId: checkoutResult.gatewayPaymentId },
      checkoutUrl: checkoutResult.checkoutUrl,
    };
  }

  async findById(id: bigint): Promise<Payment | null> {
    return this.prisma.payment.findUnique({
      where: { id },
      include: { calculation: true },
    });
  }

  async findByGatewayPaymentId(gatewayPaymentId: string, gateway: string): Promise<Payment | null> {
    return this.prisma.payment.findFirst({
      where: { gatewayPaymentId, gateway },
      include: { calculation: true },
    });
  }

  async handleWebhook(
    gatewayName: string,
    payload: Buffer,
    signature: string,
  ): Promise<WebhookResult> {
    const gateway = this.getGateway(gatewayName);
    return gateway.handleWebhook(payload, signature);
  }

  async markAsCompleted(paymentId: bigint): Promise<Payment> {
    return this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'completed',
        paidAt: new Date(),
      },
    });
  }

  async markAsFailed(paymentId: bigint, reason?: string): Promise<Payment> {
    return this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'failed',
        failedAt: new Date(),
        metadata: reason ? { failureReason: reason } : undefined,
      },
    });
  }

  async getPaymentStatus(id: bigint): Promise<{
    status: string;
    isPaid: boolean;
    paidAt?: Date;
  }> {
    const payment = await this.findById(id);

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status === 'completed') {
      return {
        status: payment.status,
        isPaid: true,
        paidAt: payment.paidAt || undefined,
      };
    }

    if (payment.gatewayPaymentId) {
      const gateway = this.getGateway(payment.gateway);
      const gatewayStatus = await gateway.getPaymentStatus(payment.gatewayPaymentId);

      if (gatewayStatus.isPaid && payment.status !== 'completed') {
        await this.markAsCompleted(payment.id);
        return {
          status: 'completed',
          isPaid: true,
          paidAt: gatewayStatus.paidAt,
        };
      }
    }

    return {
      status: payment.status,
      isPaid: false,
    };
  }

  async getPaymentStatusFull(id: bigint): Promise<{
    status: string;
    isPaid: boolean;
    paidAt?: Date;
    calculationId: number | null;
    secretCode: string | null;
    pdfReady: boolean;
    pdfUrl: string | null;
    amount: number;
    currency: string;
    tier: string;
  }> {
    const payment = await this.findById(id);

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    const calculation = (payment as typeof payment & { calculation?: { secretCode: string | null; pdfPath: string | null } }).calculation;

    let status = payment.status;
    let isPaid = payment.status === 'completed';
    let paidAt = payment.paidAt || undefined;

    if (!isPaid && payment.gatewayPaymentId) {
      const gateway = this.getGateway(payment.gateway);
      const gatewayStatus = await gateway.getPaymentStatus(payment.gatewayPaymentId);

      if (gatewayStatus.isPaid) {
        await this.markAsCompleted(payment.id);
        status = 'completed';
        isPaid = true;
        paidAt = gatewayStatus.paidAt;
      }
    }

    const appUrl = this.configService.get<string>('app.url', 'http://localhost:3000');
    const pdfReady = !!calculation?.pdfPath;
    const pdfUrl = calculation?.secretCode
      ? `${appUrl}/api/v1/calculations/${calculation.secretCode}/pdf`
      : null;

    return {
      status,
      isPaid,
      paidAt,
      calculationId: payment.calculationId ? Number(payment.calculationId) : null,
      secretCode: calculation?.secretCode || null,
      pdfReady,
      pdfUrl,
      amount: payment.amount,
      currency: payment.currency,
      tier: payment.tier,
    };
  }

  async refund(
    paymentId: bigint,
    amount?: number,
    reason?: string,
  ): Promise<{ success: boolean; message?: string }> {
    const payment = await this.findById(paymentId);

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.status !== 'completed') {
      return { success: false, message: 'Payment is not completed' };
    }

    if (!payment.gatewayPaymentId) {
      return { success: false, message: 'No gateway payment ID' };
    }

    const gateway = this.getGateway(payment.gateway);
    const result = await gateway.refund(payment.gatewayPaymentId, amount, reason);

    if (result.success) {
      await this.prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: 'refunded',
          refundedAt: new Date(),
          refundAmount: amount || payment.amount,
          refundReason: reason,
        },
      });

      this.logger.log(`Payment refunded: ${paymentId}`);
    }

    return {
      success: result.success,
      message: result.message,
    };
  }
}
