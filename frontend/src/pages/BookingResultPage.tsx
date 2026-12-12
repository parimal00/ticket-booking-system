
import { Link, Navigate, useLocation } from "react-router-dom";

import type {
    BookingResponseDTO,
    EventResponseDTO,
} from "@ticket-booking/shared";

interface BookingResultState {
    booking: BookingResponseDTO;
    event: EventResponseDTO;
}

export default function BookingResultPage() {
    const location = useLocation();

    const state = location.state as BookingResultState | null;

    // Prevent direct access without booking data.
    if (!state?.booking || !state?.event) {
        return <Navigate to="/" replace />;
    }

    const { booking, event } = state;

    const isConfirmed = booking.status === "confirmed";

    const formattedDate = new Date(event.startsAt).toLocaleString(
        undefined,
        {
            dateStyle: "medium",
            timeStyle: "short",
        },
    );

    const formattedBookingDate = new Date(
        booking.createdAt,
    ).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    });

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

            <main className="mx-auto max-w-3xl px-6 py-12">
                {/* Result status */}
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">

                    <div
                        className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
                            isConfirmed
                                ? "bg-green-100 text-green-600"
                                : "bg-red-100 text-red-600"
                        }`}
                    >
                        {isConfirmed ? (
                            <svg
                                className="h-8 w-8"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M5 13l4 4L19 7"
                                />
                            </svg>
                        ) : (
                            <svg
                                className="h-8 w-8"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        )}
                    </div>

                    <h1 className="mt-6 text-3xl font-bold tracking-tight">
                        {isConfirmed
                            ? "Booking Confirmed!"
                            : "Payment Unsuccessful"}
                    </h1>

                    <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-500">
                        {isConfirmed
                            ? "Your payment was successful and your tickets have been confirmed. We look forward to seeing you at the event!"
                            : "Unfortunately, your payment could not be processed. Your tickets have not been deducted from the available inventory."}
                    </p>

                    {/* Booking reference */}
                    <div className="mt-8 rounded-lg bg-slate-50 p-5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Booking reference
                        </p>

                        <p className="mt-2 text-xl font-bold text-slate-900">
                            #{booking.id}
                        </p>

                        <p className="mt-2 text-sm text-slate-500">
                            Created on {formattedBookingDate}
                        </p>
                    </div>
                </div>

                {/* Booking details */}
                <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-xl font-bold">
                        Booking details
                    </h2>

                    <div className="mt-5 border-b border-slate-100 pb-5">
                        <h3 className="text-lg font-semibold">
                            {event.name}
                        </h3>

                        <div className="mt-3 space-y-2 text-sm text-slate-500">
                            <p>📍 {event.venue}</p>
                            <p>📅 {formattedDate}</p>
                        </div>
                    </div>

                    {/* Ticket items */}
                    <div className="divide-y divide-slate-100">
                        {booking.items.map((item) => (
                            <div
                                key={item.ticketTierId}
                                className="flex items-center justify-between gap-4 py-5"
                            >
                                <div>
                                    <h3 className="font-semibold">
                                        {item.ticketTierName}
                                    </h3>

                                    <p className="mt-1 text-sm text-slate-500">
                                        ${(item.unitPriceCents / 100).toFixed(2)}
                                        {" "}× {item.quantity}
                                    </p>
                                </div>

                                <p className="font-semibold">
                                    ${(item.subtotalCents / 100).toFixed(2)}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* Total */}
                    <div className="flex items-center justify-between border-t border-slate-200 pt-5">
                        <span className="font-semibold">
                            Total
                        </span>

                        <span className="text-2xl font-bold text-indigo-600">
                            ${(booking.totalAmountCents / 100).toFixed(2)}
                        </span>
                    </div>
                </div>

                {/* Actions */}
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <Link
                        to="/"
                        className="flex-1 rounded-lg bg-indigo-600 px-5 py-3 text-center font-semibold text-white transition hover:bg-indigo-700"
                    >
                        Browse Events
                    </Link>

                    {!isConfirmed && (
                        <Link
                            to={`/events/${event.id}`}
                            className="flex-1 rounded-lg border border-slate-300 bg-white px-5 py-3 text-center font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            Try Booking Again
                        </Link>
                    )}
                </div>
            </main>
        </div>
    );
}
