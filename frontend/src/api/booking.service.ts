
import api from "./axios";

import type {
    ApiResponse,
    CreateBookingRequestDTO,
    BookingResponseDTO,
    BookingHistoryResponseDTO,
} from "@ticket-booking/shared";

export class BookingService {
    static async createBooking(
        bookingData: CreateBookingRequestDTO,
        idempotencyKey: string,
    ): Promise<BookingResponseDTO> {
        const response = await api.post<ApiResponse<BookingResponseDTO>>(
            "/bookings",
            bookingData,
            {
                headers: {
                    "Idempotency-Key": idempotencyKey,
                },
            },
        );

        return response.data.data;
    }

    static async getBookings(): Promise<BookingHistoryResponseDTO[]> {
        const response = await api.get<
            ApiResponse<BookingHistoryResponseDTO[]>
        >("/bookings");

        return response.data.data;
    }

    static async processPayment(
        bookingId: number,
    ): Promise<BookingResponseDTO> {
        const response = await api.post<ApiResponse<BookingResponseDTO>>(
            `/bookings/${bookingId}/pay`,
        );

        return response.data.data;
    }
}
