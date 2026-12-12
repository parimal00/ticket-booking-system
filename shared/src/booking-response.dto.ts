export interface BookingItemResponseDTO {
  ticketTierId: number;
  ticketTierName: string;
  quantity: number;
  unitPriceCents: number;
  subtotalCents: number;
}

export interface BookingResponseDTO {
  id: number;
  eventId: number;
  status: "confirmed" | "failed" | "pending"  |"processing" | "expired";
  items: BookingItemResponseDTO[];
  totalAmountCents: number;
  createdAt: string;
}

export interface BookingHistoryResponseDTO {
    id: number;
    eventId: number;
    eventName: string;
    venue: string;
    startsAt: string;
    status: "confirmed" | "failed" | "pending"  | "processing" | "expired";
    items: BookingHistoryItemDTO[];
    totalAmountCents: number;
    createdAt: string;
}

export interface BookingHistoryItemDTO {
    ticketTierId: number;
    ticketTierName: string;
    quantity: number;
    unitPriceCents: number;
    subtotalCents: number;
}