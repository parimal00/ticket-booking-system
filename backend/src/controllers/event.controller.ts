
import type { Request, Response, NextFunction } from "express";
import { EventRepository } from "../repositories/event.repository.js";
import { EventService } from "../services/event.service.js";
import { AppError } from "../utils/app-error.js";

const eventRepository = new EventRepository();
const eventService = new EventService(eventRepository);

export class EventController {
    async getAllEvents(
        _req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const events = await eventService.getAllEvents();

            res.status(200).json({
                status: "success",
                data: events,
            });
        } catch (error) {
            next(error);
        }
    }

    async getEventById(
        req: Request,
        res: Response,
        next: NextFunction,
    ): Promise<void> {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                throw new AppError("Invalid event ID", 400);
            }

            const event = await eventService.getEventById(id);

            res.status(200).json({
                status: "success",
                data: event,
            });
        } catch (error) {
            next(error);
        }
    }
}
