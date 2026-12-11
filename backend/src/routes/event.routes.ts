import { Router } from "express";
import { EventController } from "../controllers/event.controller.js";

const router = Router();

const eventController = new EventController();

router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getEventById);

export default router;