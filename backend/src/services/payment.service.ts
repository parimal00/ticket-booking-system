export interface PaymentResult {
  success: boolean;
  transactionId: string | null;
}

export class PaymentService {
  async processPayment(
    amountCents: number,
  ): Promise<PaymentResult> {
    // Simulate a payment processing delay.
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Simulate payment success or failure.
    // const success = Math.random() < 0.9;
    const success = true; 

    return {
      success,
      transactionId: success
        ? `mock_${Date.now()}`
        : null,
    };
  }
}