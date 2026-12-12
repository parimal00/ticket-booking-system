import type { Pool } from "pg";
import { AppError } from "../utils/app-error.js";

import type { BookingRepositoryInterface } from "../repositories/interfaces/booking.repository.interface.js";
import type { CreateBookingRequestDTO } from "../dtos/booking-request.dto.js";
import type { BookingResponseDTO } from "../dtos/booking-response.dto.js";
import type { PaymentProcessor } from "./payment/payment-processor.interface.js";
import { BookingMapper } from "../mappers/booking.mapper.js";
import type { PoolClient } from "pg";
import type { BookingHistoryResponseDTO, BookingRow, TicketInventoryRow } from "@ticket-booking/shared";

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

            // Prevent concurrent requests with the same idempotency key from creating duplicate bookings.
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

            // Sort ticket tier ids for consistent locking and prevent deadlocks.
            const ticketTierIds = bookingData.items
                .map((item) => item.ticketTierId)
                .sort((a, b) => a - b);

            // Lock the selected inventory rows until the transaction is completed to prevent race conditions.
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

            // Create a lookup so we can quickly find inventory by ticket tier ID.
            const inventoryByTierId = new Map(
                inventory.map((item) => [item.ticket_tier_id, item]),
            );

            const totalAmountCents = this.validateAndCalculateTotal(
                bookingData.items,
                inventoryByTierId,
            );

            for (const item of bookingData.items) {
                await this.bookingRepository.updateInventory(
                    client,
                    item.ticketTierId,
                    item.quantity,
                );
            }

            // Give the customer 10 minutes to complete payment.
            const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

            const booking = await this.bookingRepository.createBooking(
                client,
                userId,
                idempotencyKey,
                "pending",
                totalAmountCents,
                expiresAt,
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
                expiresAt: booking.expires_at?.toISOString() ?? null,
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

        // TRANSACTION A: Claim the booking.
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

            if (
                !booking.expires_at ||
                booking.expires_at <= new Date()
            ) {
                // Release the reserved inventory when the reservation expires.
                const bookingItems =
                    await this.bookingRepository.findBookingItems(
                        client,
                        bookingId,
                    );

                for (const item of bookingItems) {
                    await this.bookingRepository.restoreInventory(
                        client,
                        item.ticketTierId,
                        item.quantity,
                    );
                }

                await this.bookingRepository.updateBookingStatus(
                    client,
                    bookingId,
                    "expired",
                );

                reservationExpired = true;
            } else {
                // Claim the booking so another request cannot process it.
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

        const paymentResult = await this.paymentProcessor.processPayment(
            booking.total_amount_cents,
            `booking_${bookingId}`,
        );

        // Finalize the booking.
        const finalizeClient = await this.pool.connect();

        try {
            await finalizeClient.query("BEGIN");

            const currentBooking =
                await this.bookingRepository.findBookingByIdForUpdate(
                    finalizeClient,
                    bookingId,
                    userId,
                );

            if (!currentBooking || currentBooking.status != "processing") {
                throw new AppError(
                    "Booking is no longer available for finalization",
                    409,
                );
            }

            if (paymentResult.success) {
                await this.bookingRepository.updateBookingStatus(
                    finalizeClient,
                    bookingId,
                    "confirmed",
                );
            } else {
                const bookingItems =
                    await this.bookingRepository.findBookingItems(
                        finalizeClient,
                        bookingId,
                    );

                // Restore all reserved tickets.
                for (const item of bookingItems) {
                    await this.bookingRepository.restoreInventory(
                        finalizeClient,
                        item.ticketTierId,
                        item.quantity,
                    );
                }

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

        // Fetch the finalized booking and construct its response DTO.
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
        inventoryByTierId: Map<number, TicketInventoryRow>,
    ): number {
        let totalAmountCents = 0;

        for (const requestedItem of items) {
            const ticketInventory = inventoryByTierId.get(
                requestedItem.ticketTierId,
            );

            if (!ticketInventory) {
                throw new AppError("Invalid ticket tier", 400);
            }

            if (ticketInventory.available_quantity < requestedItem.quantity) {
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