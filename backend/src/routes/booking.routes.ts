import { Router } from "express";

import { validate } from "../middlewares/validate.middleware.js";
import { createBookingSchema } from "../validators/booking.validator.js";
import { container } from "../container.js";
import type { BookingController } from "../controllers/booking.controller.js";

const router = Router();
const bookingController = container.resolve<BookingController>("bookingController");

router.post(
  "/",
  validate(createBookingSchema),
  bookingController.createBooking.bind(bookingController),
);

router.get(
  "/",
  bookingController.getBookings.bind(bookingController),
);

router.post(
  "/:id/pay",
  bookingController.processPayment.bind(bookingController),
);

export default router;