import type { PoolClient } from "pg";

import type { BookingRepositoryInterface } from "./interfaces/booking.repository.interface.js";

import type {
    BookingRow,
    BookingItemRecord,
    TicketInventoryRow,
    ExistingBookingRow,
    BookingHistoryResponseDTO,
    BookingHistoryRow,
} from "@ticket-booking/shared";

export class BookingRepository implements BookingRepositoryInterface {
    async findInventoryForUpdate(
        client: PoolClient,
        eventId: number,
        ticketTierIds: number[],
    ): Promise<TicketInventoryRow[]> {

        //FOR UPDATE is used to lock the selected row to prevent other transactions from modifying it until the current transaction is complete.
        //This is important to prevent race conditions when multiple users are trying to book tickets for the same event at the same time.
        //ORDER BY ensures that the rows are locked in a consistent order to prevent deadlocks when multiple transactions are trying to lock the same rows.
        //FOR UPDATE of i specifies that we want to lock the rows in the ticket_inventory table

        const result = await client.query<TicketInventoryRow>(
            `
      SELECT
        t.id AS ticket_tier_id,
        t.name AS ticket_tier_name,
        t.price_cents,
        i.total_quantity,
        i.available_quantity
      FROM ticket_inventory i
      INNER JOIN ticket_tiers t
        ON t.id = i.ticket_tier_id
      WHERE t.event_id = $1
        AND t.id = ANY($2::integer[])
      ORDER BY i.ticket_tier_id
      FOR UPDATE OF i
      `,
            [eventId, ticketTierIds],
        );

        return result.rows;
    }

    async createBooking(
        client: PoolClient,
        userId: string,
        idempotencyKey: string,
        status: "confirmed" | "failed",
        totalAmountCents: number,
    ): Promise<BookingRow> {
        //the idempotency_key is used to prevent duplicate bookings in case of network issues or retries.
        //Basically we just check if a booking with the same idempotency_key already exists for the user, and if it does, we return that booking instead of creating a new one.
        //The combination of user_id and idempotency_key is unique in the bookings table

        const result = await client.query<BookingRow>(
            `
      INSERT INTO bookings (
        user_id,
        idempotency_key,
        status,
        total_amount_cents
      )
      VALUES ($1, $2, $3, $4)
      RETURNING id, user_id, status, total_amount_cents, created_at
      `,
            [userId, idempotencyKey, status, totalAmountCents],
        );

        const booking = result.rows[0];

        if (!booking) {
            throw new Error("Failed to create booking");
        }

        return booking;
    }

    async insertBookingItems(
        client: PoolClient,
        bookingId: number,
        items: BookingItemRecord[],
    ): Promise<void> {
        for (const item of items) {
            await client.query(
                `
        INSERT INTO booking_items (
          booking_id,
          ticket_tier_id,
          quantity,
          unit_price_cents
        )
        VALUES ($1, $2, $3, $4)
        `,
                [
                    bookingId,
                    item.ticketTierId,
                    item.quantity,
                    item.unitPriceCents,
                ],
            );
        }
    }

    async updateInventory(
        client: PoolClient,
        ticketTierId: number,
        quantity: number,
    ): Promise<void> {
        const result = await client.query(
            `
      UPDATE ticket_inventory
      SET
        available_quantity = available_quantity - $1,
        updated_at = NOW()
      WHERE ticket_tier_id = $2
        AND available_quantity >= $1
      `,
            [quantity, ticketTierId],
        );

        if (result.rowCount !== 1) {
            throw new Error("Ticket inventory update failed");
        }
    }

    async lockIdempotencyKey(
        client: PoolClient,
        userId: string,
        idempotencyKey: string,
    ): Promise<void> {
        // Serialize requests using the same user's idempotency key.
        await client.query(
            `
        SELECT pg_advisory_xact_lock(
            hashtextextended($1, 0)
        )
        `,
            [`${userId}:${idempotencyKey}`],
        );
    }

    async findByIdempotencyKey(
        client: PoolClient,
        userId: string,
        idempotencyKey: string,
    ): Promise<ExistingBookingRow[]> {
        const result = await client.query<ExistingBookingRow>(
            `
        SELECT
            b.id,
            t.event_id,
            b.status,
            b.total_amount_cents,
            b.created_at,
            bi.ticket_tier_id,
            t.name AS ticket_tier_name,
            bi.quantity,
            bi.unit_price_cents
        FROM bookings b
        INNER JOIN booking_items bi
            ON bi.booking_id = b.id
        INNER JOIN ticket_tiers t
            ON t.id = bi.ticket_tier_id
        WHERE b.user_id = $1
            AND b.idempotency_key = $2
        ORDER BY bi.id ASC
        `,
            [userId, idempotencyKey],
        );

        return result.rows;
    }


    async findBookingsByUserId(
        client: PoolClient,
        userId: string,
    ): Promise<BookingHistoryRow[]> {
        const result = await client.query<BookingHistoryRow>(
            `
        SELECT
            b.id AS booking_id,
            b.status,
            b.total_amount_cents,
            b.created_at,
            e.id AS event_id,
            e.name AS event_name,
            e.venue,
            e.starts_at,
            bi.ticket_tier_id,
            t.name AS ticket_tier_name,
            bi.quantity,
            bi.unit_price_cents
        FROM bookings b
        INNER JOIN booking_items bi
            ON bi.booking_id = b.id
        INNER JOIN ticket_tiers t
            ON t.id = bi.ticket_tier_id
        INNER JOIN events e
            ON e.id = t.event_id
        WHERE b.user_id = $1
        ORDER BY b.created_at DESC, b.id DESC, bi.id ASC
        `,
            [userId],
        );

        return result.rows;
    }
}