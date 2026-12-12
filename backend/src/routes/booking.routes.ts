import { Router } from "express";

import { BookingController } from "../controllers/booking.controller.js";
import { validate } from "../middlewares/validate.middleware.js";
import { createBookingSchema } from "../validators/booking.validator.js";

const router = Router();
const bookingController = new BookingController();

router.post(
  "/",
  validate(createBookingSchema),
  bookingController.createBooking,
);

router.get(
    "/",
    bookingController.getBookings,
);

router.post(
    "/:id/pay",
    bookingController.processPayment
);

export default router;