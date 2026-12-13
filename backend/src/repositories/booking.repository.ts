import type { PoolClient } from "pg";

import type { BookingRepositoryInterface } from "./interfaces/booking.repository.interface.js";

import type {
    BookingRow,
    BookingItemRecord,
    TicketInventoryRow,
    ExistingBookingRow,
    BookingHistoryResponseDTO,
    BookingHistoryRow,
    TicketReservationRow,
    TicketInventoryAvailabilityRow,
    LockedTicketInventoryRow,
} from "@ticket-booking/shared";

export class BookingRepository implements BookingRepositoryInterface {
    async findInventoryForUpdate(
        client: PoolClient,
        eventId: number,
        ticketTierIds: number[],
    ): Promise<LockedTicketInventoryRow[]> {

        //FOR UPDATE is used to lock the selected row to prevent other transactions from modifying it until the current transaction is complete.
        //This is important to prevent race conditions when multiple users are trying to book tickets for the same event at the same time.
        //ORDER BY ensures that the rows are locked in a consistent order to prevent deadlocks when multiple transactions are trying to lock the same rows.
        //FOR UPDATE of i specifies that we want to lock the rows in the ticket_inventory table

        const result = await client.query<LockedTicketInventoryRow>(
            `
        SELECT
            t.id AS ticket_tier_id,
            t.name AS ticket_tier_name,
            t.price_cents,
            i.total_quantity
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

    async findInventoryAvailability(
        client: PoolClient,
        ticketTierIds: number[],
    ): Promise<TicketInventoryAvailabilityRow[]> {
        const result = await client.query<TicketInventoryAvailabilityRow>(
            `
            SELECT
                i.ticket_tier_id,
                (
                    i.total_quantity - COALESCE(
                        SUM(
                            CASE
                                WHEN r.status = 'confirmed' THEN r.reserved_quantity
                                WHEN r.status = 'active'
                                    AND (
                                        r.expires_at > NOW()
                                        OR b.status = 'processing'
                                    )
                                THEN r.reserved_quantity
                                ELSE 0
                            END
                        ),
                        0
                    )
                )::integer AS available_quantity
            FROM ticket_inventory i
            LEFT JOIN ticket_reservations r
                ON r.ticket_tier_id = i.ticket_tier_id
            LEFT JOIN bookings b
                ON b.id = r.booking_id
            WHERE i.ticket_tier_id = ANY($1::integer[])
            GROUP BY i.ticket_tier_id, i.total_quantity
            ORDER BY i.ticket_tier_id
            `,
            [ticketTierIds],
        );

        return result.rows;
    }

    async insertTicketReservations(
        client: PoolClient,
        bookingId: number,
        items: BookingItemRecord[],
        expiresAt: Date,
    ): Promise<void> {
        for (const item of items) {
            await client.query(
                `
            INSERT INTO ticket_reservations (
                booking_id,
                ticket_tier_id,
                reserved_quantity,
                expires_at,
                status
            )
            VALUES ($1, $2, $3, $4, 'active')
            `,
                [
                    bookingId,
                    item.ticketTierId,
                    item.quantity,
                    expiresAt,
                ],
            );
        }
    }

    async findReservationsByBookingIdForUpdate(
        client: PoolClient,
        bookingId: number,
    ): Promise<TicketReservationRow[]> {
        const result = await client.query<TicketReservationRow>(
            `
        SELECT
            ticket_tier_id,
            reserved_quantity,
            expires_at,
            status
        FROM ticket_reservations
        WHERE booking_id = $1
        ORDER BY ticket_tier_id ASC
        FOR UPDATE
        `,
            [bookingId],
        );

        return result.rows;
    }

    async releaseReservations(
        client: PoolClient,
        bookingId: number,
    ): Promise<void> {
        await client.query(
            `
        UPDATE ticket_reservations
        SET
            status = 'released',
            updated_at = NOW()
        WHERE booking_id = $1
          AND status = 'active'
        `,
            [bookingId],
        );
    }

    async confirmReservations(
        client: PoolClient,
        bookingId: number,
    ): Promise<void> {
        const result = await client.query(
            `
        UPDATE ticket_reservations
        SET
            status = 'confirmed',
            updated_at = NOW()
        WHERE booking_id = $1
          AND status = 'active'
        `,
            [bookingId],
        );

        if (result.rowCount === 0) {
            throw new Error("No active reservations to confirm");
        }
    }
    async createBooking(
        client: PoolClient,
        userId: string,
        idempotencyKey: string,
        status: "pending" | "processing" | "confirmed" | "failed" | "expired",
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
        RETURNING
            id,
            user_id,
            status,
            total_amount_cents,
            created_at
        `,
            [userId, idempotencyKey, status, totalAmountCents],
        );

        const booking = result.rows[0];

        if (!booking) {
            throw new Error("Failed to create booking");
        }

        return booking;
    }

    async findBookingByIdForUpdate(
        client: PoolClient,
        bookingId: number,
        userId: string,
    ): Promise<BookingRow | null> {
        const result = await client.query<BookingRow>(
            `
        SELECT
            id,
            user_id,
            status,
            total_amount_cents,
            created_at
        FROM bookings
        WHERE id = $1
          AND user_id = $2
        FOR UPDATE
        `,
            [bookingId, userId],
        );

        return result.rows[0] ?? null;
    }

    async updateBookingStatus(
        client: PoolClient,
        bookingId: number,
        status: "pending" | "processing" | "confirmed" | "failed" | "expired",
    ): Promise<void> {
        const result = await client.query(
            `
        UPDATE bookings
        SET
            status = $1,
            updated_at = NOW()
        WHERE id = $2
        `,
            [status, bookingId],
        );

        if (result.rowCount !== 1) {
            throw new Error("Booking status update failed");
        }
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
                r.expires_at,
                bi.ticket_tier_id,
                t.name AS ticket_tier_name,
                bi.quantity,
                bi.unit_price_cents
            FROM bookings b
            INNER JOIN booking_items bi
                ON bi.booking_id = b.id
            INNER JOIN ticket_reservations r
                ON r.booking_id = b.id
                AND r.ticket_tier_id = bi.ticket_tier_id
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

    async findBookingItems(
        client: PoolClient,
        bookingId: number,
    ): Promise<BookingItemRecord[]> {
        const result = await client.query<{
            ticket_tier_id: number;
            quantity: number;
            unit_price_cents: number;
        }>(
            `
        SELECT
            ticket_tier_id,
            quantity,
            unit_price_cents
        FROM booking_items
        WHERE booking_id = $1
        ORDER BY ticket_tier_id ASC
        `,
            [bookingId],
        );

        return result.rows.map((row) => ({
            ticketTierId: row.ticket_tier_id,
            quantity: row.quantity,
            unitPriceCents: row.unit_price_cents,
        }));
    }

    async findByBookingId(
        client: PoolClient,
        bookingId: number,
        userId: string,
    ): Promise<ExistingBookingRow[]> {
        const result = await client.query<ExistingBookingRow>(
            `
                SELECT
                    b.id,
                    b.user_id,
                    b.status,
                    b.total_amount_cents,
                    b.created_at,
                    r.expires_at,
                    e.id AS event_id,
                    bi.ticket_tier_id,
                    tt.name AS ticket_tier_name,
                    bi.quantity,
                    bi.unit_price_cents
                FROM bookings b
                INNER JOIN booking_items bi
                    ON bi.booking_id = b.id
                INNER JOIN ticket_reservations r
                    ON r.booking_id = b.id
                    AND r.ticket_tier_id = bi.ticket_tier_id
                INNER JOIN ticket_tiers tt
                    ON tt.id = bi.ticket_tier_id
                INNER JOIN events e
                    ON e.id = tt.event_id
                WHERE b.id = $1
                AND b.user_id = $2
                ORDER BY bi.ticket_tier_id ASC
        `,
            [bookingId, userId],
        );

        return result.rows;
    }
}