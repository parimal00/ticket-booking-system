import type { EventRow } from "../types/event.types.js"; 
import type { EventResponseDTO } from "../dtos/event-response.dto.js";

export class EventMapper {
  static toResponseDTO(rows: EventRow[]): EventResponseDTO[] {
    const events = new Map<string, EventResponseDTO>();

    for (const row of rows) {
      let event = events.get(row.event_id);

      if (!event) {
        event = {
          id: row.event_id,
          name: row.event_name,
          venue: row.venue,
          startsAt: row.starts_at.toISOString(),
          ticketTiers: [],
        };

        events.set(row.event_id, event);
      }

      if (row.ticket_tier_id !== null) {
        if (
          row.ticket_tier_name === null ||
          row.price_cents === null ||
          row.total_quantity === null ||
          row.available_quantity === null
        ) {
          throw new Error("Invalid ticket tier data");
        }

        event.ticketTiers.push({
          id: row.ticket_tier_id,
          name: row.ticket_tier_name,
          priceCents: row.price_cents,
          totalQuantity: row.total_quantity,
          availableQuantity: row.available_quantity,
        });
      }
    }

    return Array.from(events.values());
  }
}