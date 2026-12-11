import type { PaymentProcessor } from "./payment-processor.interface.js";
import { MockPaymentProcessor } from "./mock-payment.processor.js";

export type PaymentProvider = "mock";

export class PaymentFactory {
//creates the appropriate payment processor based on the provider specified. This allows us to easily switch between different payment processors.
  static create(provider: PaymentProvider): PaymentProcessor {
    switch (provider) {
      case "mock":
        return new MockPaymentProcessor();

      default:
        throw new Error(`Unsupported payment provider: ${provider}`);
    }
  }
}