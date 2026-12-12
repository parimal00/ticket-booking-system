
import { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useEvent } from "../hooks/use-event";

export default function EventDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [quantities, setQuantities] = useState<Record<number, number>>({});

    const eventId = Number(id);

    const {
        data: event,
        isLoading,
        isError,
    } = useEvent(eventId);

    if (!Number.isInteger(eventId) || eventId <= 0) {
        return <p className="p-8 text-slate-600">Invalid event ID.</p>;
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-50 p-8 text-center text-slate-500">
                Loading event details...
            </div>
        );
    }

    if (isError || !event) {
        return (
            <div className="min-h-screen bg-slate-50 p-8 text-center">
                <p className="text-red-600">Failed to load event details.</p>
                <Link to="/" className="mt-4 inline-block text-indigo-600 hover:underline">
                    Back to events
                </Link>
            </div>
        );
    }

    const updateQuantity = (tierId: number, quantity: number) => {
        setQuantities((previous) => ({
            ...previous,
            [tierId]: quantity,
        }));
    };

    const totalTickets = Object.values(quantities).reduce(
        (total, quantity) => total + quantity,
        0
    );

    const totalPriceCents = event.ticketTiers.reduce(
        (total, tier) =>
            total + tier.priceCents * (quantities[tier.id] ?? 0),
        0
    );

    const handleContinueToCheckout = () => {
        navigate("/checkout", {
            state: {
                event,
                quantities,
            },
        });
    };
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">

            {/* Header */}
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto max-w-7xl px-6 py-5">
                    <Link to="/" className="text-2xl font-extrabold tracking-tight text-indigo-600">
                        Ticketly<span className="text-slate-900">.</span>
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-6 py-10">

                {/* Back link */}
                <Link
                    to="/"
                    className="text-sm font-medium text-slate-500 transition hover:text-indigo-600"
                >
                    ← Back to events
                </Link>

                {/* Event information */}
                <section className="mt-6 rounded-2xl bg-slate-950 px-8 py-10 text-white sm:px-10">
                    <span className="text-sm font-semibold uppercase tracking-widest text-indigo-300">
                        Live event
                    </span>

                    <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                        {event.name}
                    </h1>

                    <div className="mt-5 flex flex-col gap-3 text-sm text-slate-300 sm:flex-row sm:gap-8">
                        <p>📍 {event.venue}</p>

                        <p>
                            📅 {new Date(event.startsAt).toLocaleString(undefined, {
                                dateStyle: "medium",
                                timeStyle: "short",
                            })}
                        </p>
                    </div>
                </section>

                {/* Booking section */}
                <div className="mt-10 grid gap-8 lg:grid-cols-3">

                    {/* Ticket selection */}
                    <section className="lg:col-span-2">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold">
                                Choose your tickets
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Select the ticket type and quantity you want.
                            </p>
                        </div>

                        <div className="space-y-4">
                            {event.ticketTiers.map((tier) => {
                                const quantity = quantities[tier.id] ?? 0;

                                return (
                                    <div
                                        key={tier.id}
                                        className="flex flex-col justify-between gap-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
                                    >
                                        <div>
                                            <h3 className="text-lg font-semibold">
                                                {tier.name}
                                            </h3>

                                            <p className="mt-1 text-2xl font-bold text-indigo-600">
                                                ${(tier.priceCents / 100).toFixed(2)}
                                            </p>

                                            <p className="mt-2 text-sm text-slate-500">
                                                {tier.availableQuantity} tickets available
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-4">
                                            <button
                                                disabled={quantity === 0}
                                                onClick={() =>
                                                    updateQuantity(tier.id, quantity - 1)
                                                }
                                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-lg font-medium transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                                            >
                                                −
                                            </button>

                                            <span className="w-6 text-center font-semibold">
                                                {quantity}
                                            </span>

                                            <button
                                                disabled={quantity >= tier.availableQuantity}
                                                onClick={() =>
                                                    updateQuantity(tier.id, quantity + 1)
                                                }
                                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-lg font-medium transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Booking summary */}
                    <aside className="h-fit rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-6">
                        <h2 className="text-xl font-bold">
                            Booking summary
                        </h2>

                        <div className="mt-6 flex justify-between text-sm text-slate-500">
                            <span>Selected tickets</span>
                            <span className="font-semibold text-slate-900">
                                {totalTickets}
                            </span>
                        </div>

                        <div className="mt-4 border-t border-slate-100 pt-4">
                            {event.ticketTiers
                                .filter((tier) => (quantities[tier.id] ?? 0) > 0)
                                .map((tier) => (
                                    <div
                                        key={tier.id}
                                        className="mb-3 flex justify-between gap-3 text-sm"
                                    >
                                        <span className="text-slate-500">
                                            {tier.name} × {quantities[tier.id]}
                                        </span>

                                        <span className="font-medium">
                                            ${(
                                                tier.priceCents *
                                                (quantities[tier.id] ?? 0) /
                                                100
                                            ).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                        </div>

                        <div className="mt-5 flex justify-between border-t border-slate-200 pt-5">
                            <span className="font-semibold">Total</span>

                            <span className="text-2xl font-bold text-indigo-600">
                                ${(totalPriceCents / 100).toFixed(2)}
                            </span>
                        </div>

                        <button
                            disabled={totalTickets === 0}
                            onClick={handleContinueToCheckout}
                            className="mt-6 w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Continue to checkout
                        </button>

                        <p className="mt-4 text-center text-xs text-slate-400">
                            Your booking will be confirmed after successful payment.
                        </p>
                    </aside>
                </div>
            </main>
        </div>
    );
}
