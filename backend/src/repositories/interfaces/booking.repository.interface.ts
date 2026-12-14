import type { PoolClient } from "pg";
import type {
    BookingRow,
    BookingItemRecord,
    ExistingBookingRow,
    BookingHistoryRow,
    TicketReservationRow,
    TicketInventoryAvailabilityRow,
    LockedTicketInventoryRow,
} from "../../types/booking.types.js";

export interface BookingRepositoryInterface {
    findInventoryForUpdate(
        client: PoolClient,
        eventId: number,
        ticketTierIds: number[],
    ): Promise<LockedTicketInventoryRow[]>;

    findInventoryAvailability(
        client: PoolClient,
        ticketTierIds: number[],
    ): Promise<TicketInventoryAvailabilityRow[]>;

    insertTicketReservations(
        client: PoolClient,
        bookingId: number,
        items: BookingItemRecord[],
        expiresAt: Date,
    ): Promise<void>;


    findReservationsByBookingIdForUpdate(
        client: PoolClient,
        bookingId: number,
    ): Promise<TicketReservationRow[]>;

    confirmReservations(
        client: PoolClient,
        bookingId: number,
    ): Promise<void>;

    releaseReservations(
        client: PoolClient,
        bookingId: number,
    ): Promise<void>;
    createBooking(
        client: PoolClient,
        userId: string,
        idempotencyKey: string,
        status: "confirmed" | "failed" | "pending" | "processing" | "expired",
        totalAmountCents: number,
    ): Promise<BookingRow>;

    findBookingByIdForUpdate(
        client: PoolClient,
        bookingId: number,
        userId: string,
    ): Promise<BookingRow | null>;

    updateBookingStatus(
        client: PoolClient,
        bookingId: number,
        status: "pending" | "confirmed" | "failed" | "expired" | "processing",
    ): Promise<void>;

    insertBookingItems(
        client: PoolClient,
        bookingId: number,
        items: BookingItemRecord[],
    ): Promise<void>;

    lockIdempotencyKey(
        client: PoolClient,
        userId: string,
        idempotencyKey: string,
    ): Promise<void>;

    findByIdempotencyKey(
        client: PoolClient,
        userId: string,
        idempotencyKey: string,
    ): Promise<ExistingBookingRow[]>;

    findBookingsByUserId(
        client: PoolClient,
        userId: string,
    ): Promise<BookingHistoryRow[]>;

    findBookingItems(
        client: PoolClient,
        bookingId: number,
    ): Promise<BookingItemRecord[]>;

    findByBookingId(
        client: PoolClient,
        bookingId: number,
        userId: string,
    ): Promise<ExistingBookingRow[]>;
}