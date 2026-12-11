import type { EventRepositoryInterface } from "../repositories/interfaces/event.repository.interface.js";
import { EventMapper } from "../mappers/event.mapper.js";
import type { EventResponseDTO } from "../dtos/event-response.dto.js";
import { AppError } from "../utils/app-error.js";

export class EventService {
    constructor(
        private readonly eventRepository: EventRepositoryInterface,
    ) { }

    async getAllEvents(): Promise<EventResponseDTO[]> {
        const rows = await this.eventRepository.findAll();

        return EventMapper.toResponseDTO(rows);
    }

    async getEventById(id: number): Promise<EventResponseDTO> {
        const rows = await this.eventRepository.findById(id);

        if (rows.length === 0) {
            throw new AppError("Event not found", 404);
        }

        const events = EventMapper.toResponseDTO(rows);

        return events[0]!;
    }
}