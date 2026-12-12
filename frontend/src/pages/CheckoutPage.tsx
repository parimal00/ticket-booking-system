
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import type { EventResponseDTO } from "@ticket-booking/shared";
import { useCreateBooking } from "../hooks/use-create-booking";
import { useState } from "react";

interface CheckoutState {
    event: EventResponseDTO;
    quantities: Record<number, number>;
}

export default function CheckoutPage() {
    const location = useLocation();

    const state = location.state as CheckoutState | null;

    const navigate = useNavigate();

    const createBooking = useCreateBooking();

    // Generate one key for this checkout attempt.
    // It remains unchanged across re-renders and retries.
    const [idempotencyKey] = useState(() => crypto.randomUUID());

    // Prevent users from accessing checkout without selecting tickets.
    if (!state?.event || !state?.quantities) {
        return <Navigate to="/" replace />;
    }

    const { event, quantities } = state;

    const selectedTickets = event.ticketTiers
        .filter((tier) => (quantities[tier.id] ?? 0) > 0)
        .map((tier) => ({
            ...tier,
            quantity: quantities[tier.id] ?? 0,
        }));

    const totalTickets = selectedTickets.reduce(
        (total, ticket) => total + ticket.quantity,
        0
    );

    const totalPriceCents = selectedTickets.reduce(
        (total, ticket) => total + ticket.priceCents * ticket.quantity,
        0
    );

    // Don't allow an empty checkout.
    if (totalTickets === 0) {
        return <Navigate to={`/events/${event.id}`} replace />;
    }

    const formattedDate = new Date(event.startsAt).toLocaleString(
        undefined,
        {
            dateStyle: "medium",
            timeStyle: "short",
        }
    );

    const handleConfirmBooking = () => {
        createBooking.mutate(
            {
                bookingData: {
                    eventId: event.id,
                    items: selectedTickets.map((ticket) => ({
                        ticketTierId: ticket.id,
                        quantity: ticket.quantity,
                    })),
                },
                idempotencyKey,
            },
            {
                onSuccess: (booking) => {
                    console.log("Booking response:", booking);

                    if (booking.status === "confirmed") {
                        console.log("Booking confirmed!");
                    } else {
                        console.log("Payment failed!");
                    }

                    navigate("/booking/result", {
                        state: {
                            booking,
                            event,
                        },
                    });
                },
            },
        );
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">

            {/* Header */}
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto max-w-7xl px-6 py-5">
                    <Link
                        to="/"
                        className="text-2xl font-extrabold tracking-tight text-indigo-600"
                    >
                        Ticketly<span className="text-slate-900">.</span>
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-6 py-10">

                {/* Back link */}
                <Link
                    to={`/events/${event.id}`}
                    className="text-sm font-medium text-slate-500 transition hover:text-indigo-600"
                >
                    ← Back to event
                </Link>

                {/* Page heading */}
                <div className="mt-8">
                    <h1 className="text-3xl font-bold tracking-tight">
                        Checkout
                    </h1>

                    <p className="mt-2 text-slate-500">
                        Review your tickets before confirming your booking.
                    </p>
                </div>

                <div className="mt-10 grid gap-8 lg:grid-cols-3">

                    {/* Event and ticket details */}
                    <section className="space-y-6 lg:col-span-2">

                        {/* Event information */}
                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <span className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
                                Event details
                            </span>

                            <h2 className="mt-3 text-2xl font-bold">
                                {event.name}
                            </h2>

                            <div className="mt-4 space-y-2 text-sm text-slate-500">
                                <p>📍 {event.venue}</p>
                                <p>📅 {formattedDate}</p>
                            </div>
                        </div>

                        {/* Selected tickets */}
                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <h2 className="text-xl font-bold">
                                Your tickets
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Review your selected ticket types and quantities.
                            </p>

                            <div className="mt-6 divide-y divide-slate-100">
                                {selectedTickets.map((ticket) => (
                                    <div
                                        key={ticket.id}
                                        className="flex items-center justify-between gap-4 py-5"
                                    >
                                        <div>
                                            <h3 className="font-semibold">
                                                {ticket.name}
                                            </h3>

                                            <p className="mt-1 text-sm text-slate-500">
                                                ${(
                                                    ticket.priceCents / 100
                                                ).toFixed(2)}{" "}
                                                × {ticket.quantity}
                                            </p>
                                        </div>

                                        <p className="font-semibold">
                                            ${(
                                                ticket.priceCents *
                                                ticket.quantity /
                                                100
                                            ).toFixed(2)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Order summary */}
                    <aside className="h-fit rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-6">
                        <h2 className="text-xl font-bold">
                            Order summary
                        </h2>

                        <div className="mt-6 flex justify-between text-sm text-slate-500">
                            <span>Total tickets</span>
                            <span className="font-semibold text-slate-900">
                                {totalTickets}
                            </span>
                        </div>

                        <div className="mt-5 flex justify-between border-t border-slate-200 pt-5">
                            <span className="font-semibold">
                                Total
                            </span>

                            <span className="text-2xl font-bold text-indigo-600">
                                ${(totalPriceCents / 100).toFixed(2)}
                            </span>
                        </div>

                        <button
                            onClick={handleConfirmBooking}
                            disabled={createBooking.isPending}
                            className="mt-7 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {createBooking.isPending
                                ? "Processing booking..."
                                : "Confirm Booking"}
                        </button>

                        {createBooking.isError && (
                            <p className="mt-3 text-center text-sm text-red-600">
                                {createBooking.error.message ||
                                    "Something went wrong. Please try again."}
                            </p>
                        )}

                        <p className="mt-4 text-center text-xs leading-relaxed text-slate-400">
                            Your tickets will be reserved and your booking
                            will be confirmed after successful payment.
                        </p>

                        <div className="mt-6 rounded-lg bg-slate-50 p-4">
                            <p className="text-sm font-semibold text-slate-700">
                                Secure checkout
                            </p>

                            <p className="mt-1 text-xs leading-relaxed text-slate-500">
                                All prices are displayed in USD. Your booking
                                is subject to ticket availability at confirmation.
                            </p>
                        </div>
                    </aside>
                </div>
            </main>
        </div>
    );
}
