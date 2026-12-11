export interface BookingItemRequestDTO {
  ticketTierId: number;
  quantity: number;
}

export interface CreateBookingRequestDTO {
  eventId: number;
  items: BookingItemRequestDTO[];
}