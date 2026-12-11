import { pool } from "../database/pool.js";
import type { EventRow } from "../types/event.types.js";
import type { EventRepositoryInterface } from "./interfaces/event.repository.interface.js";

export class EventRepository implements EventRepositoryInterface {
    async findAll(): Promise<EventRow[]> {
        const result = await pool.query<EventRow>(
            `
      SELECT
        e.id AS event_id,
        e.name AS event_name,
        e.venue,
        e.starts_at,
        t.id AS ticket_tier_id,
        t.name AS ticket_tier_name,
        t.price_cents,
        i.total_quantity,
        i.available_quantity
      FROM events e
      LEFT JOIN ticket_tiers t
        ON t.event_id = e.id
      LEFT JOIN ticket_inventory i
        ON i.ticket_tier_id = t.id
      ORDER BY e.starts_at ASC, t.price_cents DESC
      `,
        );

        return result.rows;
    }

    async findById(id: number): Promise<EventRow[]> {
        const result = await pool.query<EventRow>(
            `
        SELECT
        e.id AS event_id,
        e.name AS event_name,
        e.venue,
        e.starts_at,
        t.id AS ticket_tier_id,
        t.name AS ticket_tier_name,
        t.price_cents,
        i.total_quantity,
        i.available_quantity
        FROM events e
        LEFT JOIN ticket_tiers t
        ON t.event_id = e.id
        LEFT JOIN ticket_inventory i
        ON i.ticket_tier_id = t.id
        WHERE e.id = $1
        ORDER BY t.price_cents DESC
        `,
                [id],
            );

        return result.rows;
    }
}