import type { PoolClient } from "pg";
import type {
    BookingRow,
    BookingItemRecord,
    TicketInventoryRow,
    BookingHistoryResponseDTO,
    ExistingBookingRow,
    BookingHistoryRow,
} from "@ticket-booking/shared";

export interface BookingRepositoryInterface {
    findInventoryForUpdate(
        client: PoolClient,
        eventId: number,
        ticketTierIds: number[],
    ): Promise<TicketInventoryRow[]>;

    createBooking(
        client: PoolClient,
        userId: string,
        idempotencyKey: string,
        status: "confirmed" | "failed" | "pending" | "processing" | "expired",
        totalAmountCents: number,
        expiresAt: Date | null,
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

    restoreInventory(
        client: PoolClient,
        ticketTierId: number,
        quantity: number,
    ): Promise<void>;

    insertBookingItems(
        client: PoolClient,
        bookingId: number,
        items: BookingItemRecord[],
    ): Promise<void>;

    updateInventory(
        client: PoolClient,
        ticketTierId: number,
        quantity: number,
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