export interface PaymentResult {
  success: boolean;
  transactionId: string | null;
}

// All payment providers must follow this interface.
// This allows us to switch payment providers without changing the booking logic.
export interface PaymentProcessor {
  processPayment(amountCents: number, idempotencyKey: string): Promise<PaymentResult>;
}