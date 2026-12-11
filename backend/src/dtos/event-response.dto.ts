export interface TicketTierResponseDTO {
  id: string;
  name: string;
  priceCents: number;
  totalQuantity: number;
  availableQuantity: number;
}

export interface EventResponseDTO {
  id: string;
  name: string;
  venue: string;
  startsAt: string;
  ticketTiers: TicketTierResponseDTO[];
}