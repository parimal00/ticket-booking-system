import type { EventRow } from "../../types/event.types.js";

export interface EventRepositoryInterface {
  findAll(): Promise<EventRow[]>;
    findById(id: number): Promise<EventRow[]>;
}