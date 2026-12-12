
import { useMutation } from "@tanstack/react-query";
import { BookingService } from "../api/booking.service";

interface ProcessPaymentVariables {
    bookingId: number;
}

export function useProcessPayment() {
    return useMutation({
        mutationFn: ({ bookingId }: ProcessPaymentVariables) =>
            BookingService.processPayment(bookingId),
    });
}
