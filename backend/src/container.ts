import {
    asClass,
    asValue,
    createContainer,
    InjectionMode,
} from "awilix";

import { pool } from "./database/pool.js";
import { BookingRepository } from "./repositories/booking.repository.js";
import { BookingService } from "./services/booking.service.js";
import { BookingController } from "./controllers/booking.controller.js";
import { PaymentFactory } from "./services/payment/payment.factory.js";
import { EventRepository } from "./repositories/event.repository.js";
import { EventService } from "./services/event.service.js";
import { EventController } from "./controllers/event.controller.js";

export const container = createContainer({
    injectionMode: InjectionMode.PROXY,
});

const paymentProcessor = PaymentFactory.create("mock");

container.register({
    // Infrastructure
    pool: asValue(pool),

    // Repository
    bookingRepository: asClass(BookingRepository).singleton(),

    // Payment
    paymentProcessor: asValue(paymentProcessor),

    // Service
    bookingService: asClass(BookingService).singleton(),

    // Controller
    bookingController: asClass(BookingController).singleton(),

    eventRepository: asClass(EventRepository).singleton(),

    eventService: asClass(EventService).singleton(),

    eventController: asClass(EventController).singleton(),
});