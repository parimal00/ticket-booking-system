import { Router } from "express";
import { container } from "../container.js";
import type { EventController } from "../controllers/event.controller.js";

const router = Router();

const eventController = container.resolve<EventController>("eventController");

router.get("/", eventController.getAllEvents.bind(eventController));

router.get("/:id", eventController.getEventById.bind(eventController));

export default router;