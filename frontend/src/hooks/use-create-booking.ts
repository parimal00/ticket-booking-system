
import { useMutation } from "@tanstack/react-query";

import { BookingService } from "../api/booking.service";
import type { CreateBookingRequestDTO } from "@ticket-booking/shared";

interface CreateBookingVariables {
    bookingData: CreateBookingRequestDTO;
    idempotencyKey: string;
}

export function useCreateBooking() {
    return useMutation({
        mutationFn: ({
            bookingData,
            idempotencyKey,
        }: CreateBookingVariables) =>
            BookingService.createBooking(bookingData, idempotencyKey),
    });
}
