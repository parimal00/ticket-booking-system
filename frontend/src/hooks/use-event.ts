import { useQuery } from "@tanstack/react-query";
import { EventService } from "../api/event.service";

export function useEvents() {
    return useQuery({
        queryKey: ["events"],
        queryFn: EventService.getAllEvents,
    });
}

export function useEvent(id: number) {
    return useQuery({
        queryKey: ["events", id],
        queryFn: () => EventService.getEventById(id),
        enabled: Number.isInteger(id) && id > 0,
    });
}