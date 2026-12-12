import type { Request, Response, NextFunction } from "express";

import { BookingRepository } from "../repositories/booking.repository.js";
// import { BookingService } from "../services/booking.service.js";
import { AppError } from "../utils/app-error.js";
import { PaymentFactory } from "../services/payment/payment.factory.js";

//select the payment processor to use. Just changing this parameter will change the payment processor used by the booking service.
// const paymentProcessor = PaymentFactory.create("mock");

// const bookingRepository = new BookingRepository();
// const bookingService = new BookingService(bookingRepository, paymentProcessor);

import type { BookingService } from "../services/booking.service.js";

interface BookingControllerDependencies {
    bookingService: BookingService;
}

export class BookingController {
  private readonly bookingService: BookingService;

    constructor({ bookingService }: BookingControllerDependencies) {
        this.bookingService = bookingService;
    }
  async createBooking(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      //mock user
      const userId = req.user.id;

      const idempotencyKey = req.header("Idempotency-Key");

      if (!idempotencyKey) {
        throw new AppError("Idempotency-Key header is required", 400);
      }

      const booking = await this.bookingService.createBooking(
        userId,
        idempotencyKey,
        req.body,
      );

      res.status(201).json({
        status: "success",
        data: booking,
      });
    } catch (error) {
      next(error);
    }
  }

  async getBookings(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user.id;

      const bookings = await this.bookingService.getBookingsByUserId(userId);

      res.status(200).json({
        status: "success",
        data: bookings,
      });
    } catch (error) {
      next(error);
    }
  }

  async processPayment(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      //mock user
      const userId = req.user.id;
      const bookingId = Number(req.params.id);

      const booking = await this.bookingService.processPayment(
        userId,
        bookingId,
      );

      res.status(200).json({
        success: true,
        data: booking,
      });
    } catch (error) {
      next(error);
    }
  }
}