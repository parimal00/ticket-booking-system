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
        status: "confirmed" | "failed",
        totalAmountCents: number,
    ): Promise<BookingRow>;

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
}