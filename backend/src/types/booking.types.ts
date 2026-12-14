export interface TicketInventoryRow {
  ticket_tier_id: number;
  ticket_tier_name: string;
  price_cents: number;
  total_quantity: number;
  available_quantity: number;
}

export interface BookingRow {
  id: number;
  user_id: string;
  status: "confirmed" | "failed" | "pending" | "processing" | "expired";
  total_amount_cents: number;
  created_at: Date;
}

export interface BookingItemRecord {
  ticketTierId: number;
  quantity: number;
  unitPriceCents: number;
}

export interface ExistingBookingRow {
    id: number;
    event_id: number;
    status: "confirmed" | "failed" | "pending" | "expired";
    total_amount_cents: number;
    created_at: Date;
    ticket_tier_id: number;
    ticket_tier_name: string;
    quantity: number;
    unit_price_cents: number;
    expires_at: Date | null;
}

export interface BookingHistoryRow {
    booking_id: number;
    status: "confirmed" | "failed" | "pending"  | "expired";
    total_amount_cents: number;
    created_at: Date;
    event_id: number;
    event_name: string;
    venue: string;
    starts_at: Date;
    ticket_tier_id: number;
    ticket_tier_name: string;
    quantity: number;
    unit_price_cents: number;
}


export interface LockedTicketInventoryRow {
    ticket_tier_id: number;
    ticket_tier_name: string;
    price_cents: number;
    total_quantity: number;
}

export interface TicketInventoryAvailabilityRow {
    ticket_tier_id: number;
    available_quantity: number;
}

export interface TicketReservationRow {
    ticket_tier_id: number;
    reserved_quantity: number;
    expires_at: Date;
    status: "active" | "confirmed" | "released";
}