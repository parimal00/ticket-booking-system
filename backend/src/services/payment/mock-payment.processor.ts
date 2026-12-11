import type {
  PaymentProcessor,
  PaymentResult,
} from "./payment-processor.interface.js";

export class MockPaymentProcessor implements PaymentProcessor {
  async processPayment(amountCents: number): Promise<PaymentResult> {
    // Simulate payment processing delay.
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Simulate payment success or failure.
    // const success = Math.random() < 0.9;
    const success = false

    return {
      success,
      transactionId: success ? `mock_${Date.now()}` : null,
    };
  }
}