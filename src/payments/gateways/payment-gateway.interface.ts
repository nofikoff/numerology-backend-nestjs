export interface CheckoutSessionResult {
  checkoutUrl: string;
  gatewayPaymentId: string;
  customerId?: string;
}

export interface WebhookResult {
  type: string;
  gatewayPaymentId: string;
  metadata?: Record<string, string>;
}

export interface RefundResult {
  success: boolean;
  refundId?: string;
  status?: string;
  message?: string;
}

export interface PaymentStatusResult {
  status: string;
  isPaid: boolean;
  paidAt?: Date;
}

export interface CreateCheckoutParams {
  amount: number;
  tier: string;
  currency: string;
  metadata: Record<string, string | number>;
  successUrl?: string;
  cancelUrl?: string;
}

export interface PaymentGateway {
  createCheckoutSession(params: CreateCheckoutParams): Promise<CheckoutSessionResult>;
  handleWebhook(payload: Buffer, signature: string): Promise<WebhookResult>;
  refund(gatewayPaymentId: string, amount?: number, reason?: string): Promise<RefundResult>;
  getPaymentStatus(gatewayPaymentId: string): Promise<PaymentStatusResult>;
  getName(): string;
}
