import type { Pool } from "pg";
import { AppError } from "../utils/app-error.js";

import type { BookingRepositoryInterface } from "../repositories/interfaces/booking.repository.interface.js";
import type { CreateBookingRequestDTO } from "../dtos/booking-request.dto.js";
import type { BookingResponseDTO } from "../dtos/booking-response.dto.js";
import type { PaymentProcessor } from "./payment/payment-processor.interface.js";
import { BookingMapper } from "../mappers/booking.mapper.js";
import type { PoolClient } from "pg";
import type { BookingHistoryResponseDTO, BookingRow, LockedTicketInventoryRow, TicketInventoryRow } from "@ticket-booking/shared";
import type { PaymentResult } from "./payment.service.js";

interface BookingServiceDependencies {
    bookingRepository: BookingRepositoryInterface;
    paymentProcessor: PaymentProcessor;
    pool: Pool;
}

// PaymentProcessor is injected so the booking service doesn't depend on a specific payment provider.
export class BookingService {
    private readonly bookingRepository: BookingRepositoryInterface;
    private readonly paymentProcessor: PaymentProcessor;
    private readonly pool: Pool;

    constructor({
        bookingRepository,
        paymentProcessor,
        pool,
    }: BookingServiceDependencies) {
        this.bookingRepository = bookingRepository;
        this.paymentProcessor = paymentProcessor;
        this.pool = pool;
    }


    async createBooking(
        userId: string,
        idempotencyKey: string,
        bookingData: CreateBookingRequestDTO,
    ): Promise<BookingResponseDTO> {
        const client = await this.pool.connect();

        try {
            await client.query("BEGIN");

            // Prevent duplicate bookings from concurrent requests.
            await this.bookingRepository.lockIdempotencyKey(
                client,
                userId,
                idempotencyKey,
            );

            const existingBooking = await this.getExistingBooking(
                client,
                userId,
                idempotencyKey,
            );

            if (existingBooking) {
                this.validateIdempotentRequest(existingBooking, bookingData);

                await client.query("COMMIT");

                return existingBooking;
            }

            // Sort ticket tier IDs for consistent lock ordering.
            const ticketTierIds = bookingData.items
                .map((item) => item.ticketTierId)
                .sort((a, b) => a - b);

            // Lock inventory rows before calculating availability.
            const inventory = await this.bookingRepository.findInventoryForUpdate(
                client,
                bookingData.eventId,
                ticketTierIds,
            );

            if (inventory.length !== bookingData.items.length) {
                throw new AppError(
                    "One or more selected ticket tiers are invalid for this event",
                    400,
                );
            }

            const inventoryByTierId = new Map(
                inventory.map((item) => [item.ticket_tier_id, item]),
            );

            // Calculate availability after acquiring the inventory locks.
            const availability =
                await this.bookingRepository.findInventoryAvailability(
                    client,
                    ticketTierIds,
                );

            const availabilityByTierId = new Map(
                availability.map((item) => [
                    Number(item.ticket_tier_id),
                    item.available_quantity,
                ]),
            );

            // Validate that enough tickets are available.
            for (const item of bookingData.items) {
                console.log("item", item)
                console.log("availabilityByTierId", availabilityByTierId)
                const availableQuantity = availabilityByTierId.get(
                    item.ticketTierId,
                );

                console.log("available_quanityt", availableQuantity)
                if (
                    availableQuantity === undefined ||
                    availableQuantity < item.quantity
                ) {
                    throw new AppError(
                        "Not enough tickets available for the selected ticket tier",
                        409,
                    );
                }
            }

            const totalAmountCents = this.validateAndCalculateTotal(
                bookingData.items,
                inventoryByTierId,
                availabilityByTierId,
            );

            // Give the customer 10 minutes to complete payment.
            const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

            const booking = await this.bookingRepository.createBooking(
                client,
                userId,
                idempotencyKey,
                "pending",
                totalAmountCents,
            );

            const bookingItems = BookingMapper.toBookingItemRecords(
                bookingData.items,
                inventoryByTierId,
            );

            await this.bookingRepository.insertBookingItems(
                client,
                booking.id,
                bookingItems,
            );

            // Create temporary reservations instead of decrementing inventory.
            await this.bookingRepository.insertTicketReservations(
                client,
                booking.id,
                bookingItems,
                expiresAt,
            );

            const response: BookingResponseDTO = {
                id: booking.id,
                eventId: bookingData.eventId,
                status: booking.status,
                items: BookingMapper.toBookingItemResponseDTO(
                    bookingItems,
                    inventoryByTierId,
                ),
                totalAmountCents,
                createdAt: booking.created_at.toISOString(),
                expiresAt: expiresAt.toISOString(),
            };

            await client.query("COMMIT");

            return response;
        } catch (error) {
            await client.query("ROLLBACK");
            throw error;
        } finally {
            client.release();
        }
    }


    async processPayment(
        userId: string,
        bookingId: number,
    ): Promise<BookingResponseDTO> {
        let booking: BookingRow | null = null;
        let reservationExpired = false;

        // TRANSACTION A: Validate and claim the booking.
        const client = await this.pool.connect();

        try {
            await client.query("BEGIN");

            booking = await this.bookingRepository.findBookingByIdForUpdate(
                client,
                bookingId,
                userId,
            );

            if (!booking) {
                throw new AppError("Booking not found", 404);
            }

            if (booking.status !== "pending") {
                throw new AppError(
                    `Cannot process payment for a booking with status: ${booking.status}`,
                    409,
                );
            }

            const reservations =
                await this.bookingRepository.findReservationsByBookingIdForUpdate(
                    client,
                    bookingId,
                );

            const bookingItems =
                await this.bookingRepository.findBookingItems(
                    client,
                    bookingId,
                );

            const allReservationsValid =
                reservations.length > 0 &&
                reservations.length === bookingItems.length &&
                reservations.every((reservation) => {
                    const matchingItem = bookingItems.find(
                        (item) =>
                            item.ticketTierId === reservation.ticket_tier_id,
                    );

                    return (
                        reservation.status === "active" &&
                        reservation.expires_at > new Date() &&
                        matchingItem !== undefined &&
                        matchingItem.quantity === reservation.reserved_quantity
                    );
                });

            if (!allReservationsValid) {
                await this.bookingRepository.releaseReservations(
                    client,
                    bookingId,
                );

                await this.bookingRepository.updateBookingStatus(
                    client,
                    bookingId,
                    "expired",
                );

                reservationExpired = true;
            } else {
                await this.bookingRepository.updateBookingStatus(
                    client,
                    bookingId,
                    "processing",
                );
            }

            await client.query("COMMIT");
        } catch (error) {
            await client.query("ROLLBACK");
            throw error;
        } finally {
            client.release();
        }

        if (reservationExpired) {
            throw new AppError("Booking reservation has expired", 409);
        }

        if (!booking) {
            throw new Error("Booking could not be loaded");
        }

        // PAYMENT: Execute outside the database transaction.
        let paymentResult: PaymentResult;

        try {
            paymentResult = await this.paymentProcessor.processPayment(
                booking.total_amount_cents,
                `booking_${bookingId}`,
            );
        } catch (error) {
            // PAYMENT EXCEPTION: Release reservations if payment
            // is definitely known to have failed.
            const failureClient = await this.pool.connect();

            try {
                await failureClient.query("BEGIN");

                const currentBooking =
                    await this.bookingRepository.findBookingByIdForUpdate(
                        failureClient,
                        bookingId,
                        userId,
                    );

                if (currentBooking?.status === "processing") {
                    await this.bookingRepository.releaseReservations(
                        failureClient,
                        bookingId,
                    );

                    await this.bookingRepository.updateBookingStatus(
                        failureClient,
                        bookingId,
                        "failed",
                    );
                }

                await failureClient.query("COMMIT");
            } catch (finalizationError) {
                await failureClient.query("ROLLBACK");
                throw finalizationError;
            } finally {
                failureClient.release();
            }

            throw error;
        }

        // TRANSACTION B: Finalize the booking.
        const finalizeClient = await this.pool.connect();

        try {
            await finalizeClient.query("BEGIN");

            const currentBooking =
                await this.bookingRepository.findBookingByIdForUpdate(
                    finalizeClient,
                    bookingId,
                    userId,
                );

            if (!currentBooking || currentBooking.status !== "processing") {
                throw new AppError(
                    "Booking is no longer available for finalization",
                    409,
                );
            }

            const reservations =
                await this.bookingRepository.findReservationsByBookingIdForUpdate(
                    finalizeClient,
                    bookingId,
                );

            if (
                reservations.length === 0 ||
                reservations.some(
                    (reservation) => reservation.status !== "active",
                )
            ) {
                throw new AppError(
                    "Booking reservations are no longer valid",
                    409,
                );
            }

            if (paymentResult.success) {
                await this.bookingRepository.confirmReservations(
                    finalizeClient,
                    bookingId,
                );

                await this.bookingRepository.updateBookingStatus(
                    finalizeClient,
                    bookingId,
                    "confirmed",
                );
            } else {
                await this.bookingRepository.releaseReservations(
                    finalizeClient,
                    bookingId,
                );

                await this.bookingRepository.updateBookingStatus(
                    finalizeClient,
                    bookingId,
                    "failed",
                );
            }

            await finalizeClient.query("COMMIT");
        } catch (error) {
            await finalizeClient.query("ROLLBACK");
            throw error;
        } finally {
            finalizeClient.release();
        }

        // FETCH: Return the finalized booking.
        const responseClient = await this.pool.connect();

        try {
            const rows = await this.bookingRepository.findByBookingId(
                responseClient,
                bookingId,
                userId,
            );

            return BookingMapper.toExistingBookingResponseDTO(rows);
        } finally {
            responseClient.release();
        }
    }

    async getBookingsByUserId(
        userId: string,
    ): Promise<BookingHistoryResponseDTO[]> {
        const client = await this.pool.connect();
        try {
            const bookings = await this.bookingRepository.findBookingsByUserId(
                client,
                userId,
            );

            return BookingMapper.toBookingHistoryDTOs(bookings);
        } finally {
            client.release();
        }
    }

    private async getExistingBooking(
        client: PoolClient,
        userId: string,
        idempotencyKey: string,
    ): Promise<BookingResponseDTO | null> {
        const rows = await this.bookingRepository.findByIdempotencyKey(
            client,
            userId,
            idempotencyKey,
        );

        if (rows.length === 0) {
            return null;
        }

        return BookingMapper.toExistingBookingResponseDTO(rows);
    }

    private validateIdempotentRequest(
        existingBooking: BookingResponseDTO,
        bookingData: CreateBookingRequestDTO,
    ): void {
        const sameItems =
            existingBooking.eventId == bookingData.eventId &&
            existingBooking.items.length == bookingData.items.length &&
            existingBooking.items.every((existingItem) =>
                bookingData.items.some(
                    (requestedItem) =>
                        requestedItem.ticketTierId == existingItem.ticketTierId &&
                        requestedItem.quantity == existingItem.quantity,
                ),
            );

        if (!sameItems) {
            throw new AppError(
                "Idempotency key has already been used for a different request",
                409,
            );
        }
    }

    private validateAndCalculateTotal(
        items: CreateBookingRequestDTO["items"],
        inventoryByTierId: Map<number, LockedTicketInventoryRow>,
        availabilityByTierId: Map<number, number>,
    ): number {
        let totalAmountCents = 0;

        for (const requestedItem of items) {
            const ticketInventory = inventoryByTierId.get(
                requestedItem.ticketTierId,
            );

            if (!ticketInventory) {
                throw new AppError("Invalid ticket tier", 400);
            }

            const availableQuantity = availabilityByTierId.get(
                requestedItem.ticketTierId,
            );

            if (
                availableQuantity === undefined ||
                availableQuantity < requestedItem.quantity
            ) {
                throw new AppError(
                    `Insufficient tickets available for ${ticketInventory.ticket_tier_name}`,
                    409,
                );
            }

            totalAmountCents +=
                ticketInventory.price_cents * requestedItem.quantity;
        }

        return totalAmountCents;
    }
}