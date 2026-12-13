import type { PoolClient } from "pg";
import type { BookingRepositoryInterface } from "../repositories/interfaces/booking.repository.interface.js";

interface BookingItemLike {
    ticketTierId: number;
    quantity: number;
}

export class BookingReservationService {
    constructor(private readonly bookingRepository: BookingRepositoryInterface) {}

    async areAllValid(
        client: PoolClient,
        bookingId: number,
        bookingItems: BookingItemLike[],
        now: Date = new Date(),
    ): Promise<boolean> {
        const reservations =
            await this.bookingRepository.findReservationsByBookingIdForUpdate(
                client,
                bookingId,
            );

        if (
            reservations.length === 0 ||
            reservations.length !== bookingItems.length
        ) {
            return false;
        }

        const quantityByTierId = new Map(
            bookingItems.map((item) => [item.ticketTierId, item.quantity]),
        );

        return reservations.every((reservation) => {
            const expectedQuantity = quantityByTierId.get(
                reservation.ticket_tier_id,
            );

            return (
                reservation.status === "active" &&
                reservation.expires_at > now &&
                expectedQuantity !== undefined &&
                expectedQuantity === reservation.reserved_quantity
            );
        });
    }

    async expireBooking(client: PoolClient, bookingId: number): Promise<void> {
        await this.bookingRepository.releaseReservations(client, bookingId);
        await this.bookingRepository.updateBookingStatus(
            client,
            bookingId,
            "expired",
        );
    }

    async finalizeFromPayment(
        client: PoolClient,
        bookingId: number,
        paymentSucceeded: boolean,
    ): Promise<void> {
        if (paymentSucceeded) {
            await this.bookingRepository.confirmReservations(client, bookingId);
            await this.bookingRepository.updateBookingStatus(
                client,
                bookingId,
                "confirmed",
            );
            return;
        }

        await this.bookingRepository.releaseReservations(client, bookingId);
        await this.bookingRepository.updateBookingStatus(
            client,
            bookingId,
            "failed",
        );
    }
}