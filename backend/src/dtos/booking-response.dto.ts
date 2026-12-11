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
  status: "confirmed" | "failed";
  items: BookingItemResponseDTO[];
  totalAmountCents: number;
  createdAt: string;
}