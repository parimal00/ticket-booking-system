import api from "./axios";
import type { ApiResponse, EventResponseDTO } from "@ticket-booking/shared";

export class EventService {
    static async getAllEvents(): Promise<EventResponseDTO[]> {
        const response = await api.get<ApiResponse<EventResponseDTO[]>>("/events");

        return response.data.data;
    }

    static async getEventById(id: number): Promise<EventResponseDTO> {
        const response = await api.get<ApiResponse<EventResponseDTO>>(`/events/${id}`);

        return response.data.data;
    }
}