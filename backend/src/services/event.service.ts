import type { EventRepositoryInterface } from "../repositories/interfaces/event.repository.interface.js";
import { EventMapper } from "../mappers/event.mapper.js";
import type { EventResponseDTO } from "../dtos/event-response.dto.js";
import { AppError } from "../utils/app-error.js";

interface EventServiceDependencies {
    eventRepository: EventRepositoryInterface;
}
export class EventService {
    private readonly eventRepository: EventRepositoryInterface;

    constructor({ eventRepository }: EventServiceDependencies) {
        this.eventRepository = eventRepository;
    }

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