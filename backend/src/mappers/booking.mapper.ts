import type { BookingItemRecord, ExistingBookingRow, TicketInventoryRow } from "../types/booking.types.js";
import type { BookingItemResponseDTO, BookingResponseDTO } from "../dtos/booking-response.dto.js";
import type { CreateBookingRequestDTO } from "../dtos/booking-request.dto.js";
import { AppError } from "../utils/app-error.js";

export class BookingMapper {
    static toBookingItemResponseDTO(
        items: BookingItemRecord[],
        inventoryByTierId: Map<number, TicketInventoryRow>,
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
        inventoryByTierId: Map<number, TicketInventoryRow>,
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
}