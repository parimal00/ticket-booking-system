export interface TicketTierResponseDTO {
  id: number;
  name: string;
  priceCents: number;
  totalQuantity: number;
  availableQuantity: number;
}

export interface EventResponseDTO {
  id: number;
  name: string;
  venue: string;
  startsAt: string;
  ticketTiers: TicketTierResponseDTO[];
}