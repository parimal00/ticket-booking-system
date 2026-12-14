import type { BookingHistoryResponseDTO } from "@ticket-booking/shared"
import type {  BookingHistoryRow, BookingItemRecord, ExistingBookingRow, LockedTicketInventoryRow, TicketInventoryRow } from "../types/booking.types.js"
import type { BookingItemResponseDTO, BookingResponseDTO } from "../dtos/booking-response.dto.js";
import type { CreateBookingRequestDTO } from "../dtos/booking-request.dto.js";
import { AppError } from "../utils/app-error.js";

export class BookingMapper {
    static toBookingItemResponseDTO(
        items: BookingItemRecord[],
        inventoryByTierId: Map<number, LockedTicketInventoryRow>,
    ): BookingItemResponseDTO[] {
        return items.map((item) => {
            const ticketInventory = inventoryByTierId.get(item.ticketTierId);

            if (!ticketInventory) {
                throw new Error("Ticket inventory not found");
            }

            return {
                ticketTierId: item.ticketTierId,
                ticketTierName: ticketInventory.ticket_tier_name,
                quantity: item.quantity,
                unitPriceCents: item.unitPriceCents,
                subtotalCents: item.unitPriceCents * item.quantity,
            };
        });
    }

    static toExistingBookingResponseDTO(
        rows: ExistingBookingRow[],
    ): BookingResponseDTO {
        const firstRow = rows[0];

        if (!firstRow) {
            throw new Error("Booking not found");
        }

        return {
            id: firstRow.id,
            eventId: firstRow.event_id,
            status: firstRow.status,
            totalAmountCents: firstRow.total_amount_cents,
            createdAt: firstRow.created_at.toISOString(),
            expiresAt: firstRow.expires_at?.toISOString() ?? null,
            items: rows.map((row) => ({
                ticketTierId: row.ticket_tier_id,
                ticketTierName: row.ticket_tier_name,
                quantity: row.quantity,
                unitPriceCents: row.unit_price_cents,
                subtotalCents: row.unit_price_cents * row.quantity,
            })),
        };
    }

    static toBookingItemRecords(
        items: CreateBookingRequestDTO["items"],
        inventoryByTierId: Map<number, LockedTicketInventoryRow>,
    ): BookingItemRecord[] {
        return items.map((item) => {
            const ticketInventory = inventoryByTierId.get(item.ticketTierId);

            if (!ticketInventory) {
                throw new AppError("Invalid ticket tier", 400);
            }

            return {
                ticketTierId: item.ticketTierId,
                quantity: item.quantity,
                unitPriceCents: ticketInventory.price_cents,
            };
        });
    }

    static toBookingHistoryDTOs(
        rows: BookingHistoryRow[],
    ): BookingHistoryResponseDTO[] {
        const bookings = new Map<number, BookingHistoryResponseDTO>();

        for (const row of rows) {
            const bookingId = Number(row.booking_id);

            let booking = bookings.get(bookingId);

            if (!booking) {
                booking = {
                    id: bookingId,
                    eventId: Number(row.event_id),
                    eventName: row.event_name,
                    venue: row.venue,
                    startsAt: new Date(row.starts_at).toISOString(),
                    status: row.status,
                    items: [],
                    totalAmountCents: row.total_amount_cents,
                    createdAt: new Date(row.created_at).toISOString(),
                };

                bookings.set(bookingId, booking);
            }

            const quantity = row.quantity;
            const unitPriceCents = row.unit_price_cents;

            booking.items.push({
                ticketTierId: Number(row.ticket_tier_id),
                ticketTierName: row.ticket_tier_name,
                quantity,
                unitPriceCents,
                subtotalCents: quantity * unitPriceCents,
            });
        }

        return Array.from(bookings.values());
    }
}