import type { Pool, PoolClient } from "pg";
import type {
    BookingHistoryResponseDTO,
} from "@ticket-booking/shared";
import type {
    BookingRow,
    LockedTicketInventoryRow,
} from "../types/booking.types.js";
import { withTransaction } from "../database/with-transaction.js";
import { BookingMapper } from "../mappers/booking.mapper.js";
import type { BookingRepositoryInterface } from "../repositories/interfaces/booking.repository.interface.js";
import type { CreateBookingRequestDTO } from "../dtos/booking-request.dto.js";
import type { BookingResponseDTO } from "../dtos/booking-response.dto.js";
import { AppError } from "../utils/app-error.js";
import { BookingReservationService } from "./booking-reservation.service.js";
import type { PaymentProcessor } from "./payment/payment-processor.interface.js";

const RESERVATION_TTL_MS = 10 * 60 * 1000;

interface BookingServiceDependencies {
    bookingRepository: BookingRepositoryInterface;
    paymentProcessor: PaymentProcessor;
    pool: Pool;
}

export class BookingService {
    private readonly bookingRepository: BookingRepositoryInterface;
    private readonly paymentProcessor: PaymentProcessor;
    private readonly pool: Pool;
    private readonly reservations: BookingReservationService;

    constructor({
        bookingRepository,
        paymentProcessor,
        pool,
    }: BookingServiceDependencies) {
        this.bookingRepository = bookingRepository;
        this.paymentProcessor = paymentProcessor;
        this.pool = pool;
        this.reservations = new BookingReservationService(bookingRepository);
    }

    async createBooking(
        userId: string,
        idempotencyKey: string,
        bookingData: CreateBookingRequestDTO,
    ): Promise<BookingResponseDTO> {
        return withTransaction(this.pool, async (client) => {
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
                //we are validating the request to ensure that the same idempotency key is not used for a different request
                this.validateIdempotentRequest(existingBooking, bookingData);
                return existingBooking;
            }

            const { inventoryByTierId, availabilityByTierId } =
                await this.loadLockedInventoryAndAvailability(
                    client,
                    bookingData,
                );

            const totalAmountCents = this.calculateTotalAmountCents(
                bookingData.items,
                inventoryByTierId,
                availabilityByTierId,
            );

            const expiresAt = new Date(Date.now() + RESERVATION_TTL_MS);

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

            await this.bookingRepository.insertTicketReservations(
                client,
                booking.id,
                bookingItems,
                expiresAt,
            );

            return {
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
        });
    }

    async processPayment(
        userId: string,
        bookingId: number,
    ): Promise<BookingResponseDTO> {
        const booking = await this.claimBookingForPayment(userId, bookingId);

        let paymentSucceeded: boolean;
        try {
            const result = await this.paymentProcessor.processPayment(
                booking.total_amount_cents,
                `booking_${bookingId}`,
            );
            paymentSucceeded = result.success;
        } catch (error) {
            await this.markBookingFailedOnError(userId, bookingId);
            throw error;
        }

        await this.finalizePayment(userId, bookingId, paymentSucceeded);

        return this.loadBookingResponse(userId, bookingId);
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

    private async claimBookingForPayment(
        userId: string,
        bookingId: number,
    ): Promise<BookingRow> {
        return withTransaction(this.pool, async (client) => {
            const booking =
                await this.bookingRepository.findBookingByIdForUpdate(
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

            const bookingItems = await this.bookingRepository.findBookingItems(
                client,
                bookingId,
            );

            const valid = await this.reservations.areAllValid(
                client,
                bookingId,
                bookingItems,
            );

            if (!valid) {
                await this.reservations.expireBooking(client, bookingId);
                throw new AppError("Booking reservation has expired", 409);
            }

            await this.bookingRepository.updateBookingStatus(
                client,
                bookingId,
                "processing",
            );

            return booking;
        });
    }

    private async markBookingFailedOnError(
        userId: string,
        bookingId: number,
    ): Promise<void> {
        await withTransaction(this.pool, async (client) => {
            const currentBooking =
                await this.bookingRepository.findBookingByIdForUpdate(
                    client,
                    bookingId,
                    userId,
                );

            if (currentBooking?.status === "processing") {
                await this.reservations.finalizeFromPayment(
                    client,
                    bookingId,
                    false,
                );
            }
        });
    }

    private async finalizePayment(
        userId: string,
        bookingId: number,
        paymentSucceeded: boolean,
    ): Promise<void> {
        await withTransaction(this.pool, async (client) => {
            const currentBooking =
                await this.bookingRepository.findBookingByIdForUpdate(
                    client,
                    bookingId,
                    userId,
                );

            if (!currentBooking || currentBooking.status !== "processing") {
                throw new AppError(
                    "Booking is no longer available for finalization",
                    409,
                );
            }

            await this.reservations.finalizeFromPayment(
                client,
                bookingId,
                paymentSucceeded,
            );
        });
    }

    private async loadBookingResponse(
        userId: string,
        bookingId: number,
    ): Promise<BookingResponseDTO> {
        const client = await this.pool.connect();
        try {
            const rows = await this.bookingRepository.findByBookingId(
                client,
                bookingId,
                userId,
            );
            return BookingMapper.toExistingBookingResponseDTO(rows);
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
        return rows.length === 0
            ? null
            : BookingMapper.toExistingBookingResponseDTO(rows);
    }

    private validateIdempotentRequest(
        existingBooking: BookingResponseDTO,
        bookingData: CreateBookingRequestDTO,
    ): void {
        const sameItems =
            existingBooking.eventId === bookingData.eventId &&
            existingBooking.items.length === bookingData.items.length &&
            existingBooking.items.every((existingItem) =>
                bookingData.items.some(
                    (requestedItem) =>
                        requestedItem.ticketTierId ===
                            existingItem.ticketTierId &&
                        requestedItem.quantity === existingItem.quantity,
                ),
            );

        if (!sameItems) {
            throw new AppError(
                "Idempotency key has already been used for a different request",
                409,
            );
        }
    }

    private async loadLockedInventoryAndAvailability(
        client: PoolClient,
        bookingData: CreateBookingRequestDTO,
    ): Promise<{
        inventoryByTierId: Map<number, LockedTicketInventoryRow>;
        availabilityByTierId: Map<number, number>;
    }> {
        const ticketTierIds = [
            ...new Set(bookingData.items.map((item) => item.ticketTierId)),
        ].sort((a, b) => a - b);

        const inventory = await this.bookingRepository.findInventoryForUpdate(
            client,
            bookingData.eventId,
            ticketTierIds,
        );

        if (inventory.length !== ticketTierIds.length) {
            throw new AppError(
                "One or more selected ticket tiers are invalid for this event",
                400,
            );
        }

        const availability =
            await this.bookingRepository.findInventoryAvailability(
                client,
                ticketTierIds,
            );

        return {
            inventoryByTierId: new Map(
                inventory.map((item) => [item.ticket_tier_id, item]),
            ),
            availabilityByTierId: new Map(
                availability.map((item) => [
                    Number(item.ticket_tier_id),
                    item.available_quantity,
                ]),
            ),
        };
    }

    private calculateTotalAmountCents(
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