export interface EventRow {
  event_id: string;
  event_name: string;
  venue: string;
  starts_at: Date;

  ticket_tier_id: string | null;
  ticket_tier_name: string | null;
  price_cents: number | null;

  total_quantity: number | null;
  available_quantity: number | null;
}