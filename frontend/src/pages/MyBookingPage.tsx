
import { Link } from "react-router-dom";
import { useBookings } from "../hooks/use-bookings";

export default function MyBookingsPage() {
    const { data: bookings, isLoading, isError, refetch } = useBookings();

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <p className="text-slate-500">Loading your bookings...</p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4">
                <p className="text-red-600">
                    Unable to load your bookings.
                </p>
                <button
                    onClick={() => refetch()}
                    className="rounded-lg bg-indigo-600 px-5 py-2.5 text-white hover:bg-indigo-700"
                >
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
                    <Link to="/" className="text-2xl font-bold text-indigo-600">
                        Ticketly
                    </Link>

                    <Link
                        to="/"
                        className="text-sm font-medium text-slate-600 hover:text-indigo-600"
                    >
                        Browse Events
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-6 py-12">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                        My Bookings
                    </h1>
                    <p className="mt-2 text-slate-500">
                        View and manage your ticket bookings.
                    </p>
                </div>

                {!bookings || bookings.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
                        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-2xl">
                            🎟️
                        </div>

                        <h2 className="text-xl font-semibold text-slate-900">
                            No bookings yet
                        </h2>

                        <p className="mt-2 text-slate-500">
                            You haven't booked any tickets yet.
                        </p>

                        <Link
                            to="/"
                            className="mt-6 inline-flex rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                        >
                            Explore Events
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {bookings.map((booking) => (
                            <article
                                key={booking.id}
                                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                            >
                                <div className="flex flex-col gap-4 border-b border-slate-100 p-6 sm:flex-row sm:items-start sm:justify-between">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                            Booking #{booking.id}
                                        </p>

                                        <h2 className="mt-2 text-xl font-bold text-slate-900">
                                            {booking.eventName}
                                        </h2>

                                        <p className="mt-1 text-sm text-slate-500">
                                            {booking.venue}
                                        </p>

                                        <p className="mt-2 text-sm text-slate-500">
                                            Event date:{" "}
                                            {new Date(
                                                booking.startsAt,
                                            ).toLocaleString()}
                                        </p>
                                    </div>

                                    <span
                                        className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-semibold ${
                                            booking.status === "confirmed"
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-red-50 text-red-700"
                                        }`}
                                    >
                                        {booking.status === "confirmed"
                                            ? "Confirmed"
                                            : "Failed"}
                                    </span>
                                </div>

                                <div className="p-6">
                                    <h3 className="mb-4 text-sm font-semibold text-slate-900">
                                        Ticket Details
                                    </h3>

                                    <div className="space-y-3">
                                        {booking.items.map((item) => (
                                            <div
                                                key={item.ticketTierId}
                                                className="flex items-center justify-between gap-4 text-sm"
                                            >
                                                <div>
                                                    <p className="font-medium text-slate-800">
                                                        {item.ticketTierName}
                                                    </p>
                                                    <p className="mt-1 text-slate-500">
                                                        {item.quantity} × $
                                                        {(item.unitPriceCents / 100).toFixed(2)}
                                                    </p>
                                                </div>

                                                <p className="font-medium text-slate-700">
                                                    $
                                                    {(item.subtotalCents / 100).toFixed(2)}
                                                </p>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-5">
                                        <div>
                                            <p className="text-xs text-slate-400">
                                                Booked on{" "}
                                                {new Date(
                                                    booking.createdAt,
                                                ).toLocaleDateString()}
                                            </p>
                                            <p className="mt-1 text-sm font-semibold text-slate-700">
                                                Total
                                            </p>
                                        </div>

                                        <p className="text-xl font-bold text-slate-900">
                                            $
                                            {(booking.totalAmountCents / 100).toFixed(2)}
                                        </p>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}
