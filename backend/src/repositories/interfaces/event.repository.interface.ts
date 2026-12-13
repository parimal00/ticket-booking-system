import type { EventRow } from "@ticket-booking/shared";

export interface EventRepositoryInterface {
  findAll(): Promise<EventRow[]>;
    findById(id: number): Promise<EventRow[]>;
}