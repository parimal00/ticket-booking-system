export interface PaymentResult {
  success: boolean;
  transactionId: string | null;
}

export class PaymentService {
  async processPayment(
    amountCents: number,
    idempotencyKey: string,
  ): Promise<PaymentResult> {
    await new Promise((resolve) => setTimeout(resolve, 500));

    const success = true;

    return {
      success,
      transactionId: success
        ? `mock_${idempotencyKey}`
        : null,
    };
  }
}