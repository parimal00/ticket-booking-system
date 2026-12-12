
import { Link } from "react-router-dom";
import { useEvents } from "../hooks/use-event";

export default function EventListPage() {
    const {
        data: events,
        isLoading,
        isError,
        refetch,
    } = useEvents();

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">

            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
                    <Link to="/" className="text-2xl font-extrabold tracking-tight text-indigo-600">
                        Ticketly<span className="text-slate-900">.</span>
                    </Link>

                    <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
                        <a href="#events" className="transition hover:text-indigo-600">
                            Explore Events
                        </a>
                        <span className="hidden sm:inline">
                            Your next experience starts here.
                        </span>
                    </nav>
                </div>
            </header>

            <section className="bg-slate-950 px-6 py-20 text-white">
                <div className="mx-auto max-w-7xl">
                    <div className="max-w-2xl">
                        <span className="rounded-full border border-indigo-400/30 bg-indigo-400/10 px-4 py-2 text-sm font-medium text-indigo-300">
                            Discover live experiences
                        </span>

                        <h1 className="mt-8 text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
                            Make memories.
                            <br />
                            <span className="text-indigo-400">
                                Experience live.
                            </span>
                        </h1>

                        <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-400">
                            Discover amazing concerts, explore upcoming events,
                            and secure your tickets in just a few clicks.
                        </p>

                        <a
                            href="#events"
                            className="mt-8 inline-flex rounded-lg bg-indigo-600 px-7 py-3.5 font-semibold text-white transition hover:bg-indigo-500"
                        >
                            Explore events
                        </a>
                    </div>
                </div>
            </section>

            <main id="events" className="mx-auto max-w-7xl px-6 py-16">
                <div className="mb-10">
                    <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
                        Discover
                    </p>

                    <h2 className="mt-2 text-3xl font-bold tracking-tight">
                        Upcoming events
                    </h2>

                    <p className="mt-2 text-slate-500">
                        Find your next unforgettable experience.
                    </p>
                </div>

                {isLoading && (
                    <div className="py-16 text-center text-slate-500">
                        Loading events...
                    </div>
                )}

                {isError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
                        <p className="font-medium text-red-700">
                            We couldn't load the events.
                        </p>

                        <button
                            onClick={() => refetch()}
                            className="mt-4 rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700"
                        >
                            Try again
                        </button>
                    </div>
                )}

                {!isLoading && !isError && events?.length === 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
                        <h3 className="text-xl font-semibold">
                            No events available
                        </h3>
                        <p className="mt-2 text-slate-500">
                            Check back later for upcoming events.
                        </p>
                    </div>
                )}

                {!isLoading && !isError && events && events.length > 0 && (
                    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                        {events.map((event) => {
                            const lowestPrice = Math.min(
                                ...event.ticketTiers.map(
                                    (tier) => tier.priceCents
                                )
                            );

                            const availableTickets = event.ticketTiers.reduce(
                                (total, tier) =>
                                    total + tier.availableQuantity,
                                0
                            );

                            return (
                                <article
                                    key={event.id}
                                    className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                                >
                                    <div className="relative flex h-52 items-end overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-600 p-6">
                                        <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full border-[30px] border-white/10" />

                                        <div className="absolute right-8 top-8 h-24 w-24 rounded-full bg-violet-400/20 blur-2xl" />

                                        <div className="relative">
                                            <span className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-200">
                                                Live event
                                            </span>

                                            <h3 className="mt-2 max-w-sm text-2xl font-extrabold text-white">
                                                {event.name}
                                            </h3>
                                        </div>
                                    </div>

                                    <div className="p-6">
                                        <div className="space-y-3 text-sm text-slate-500">
                                            <p className="flex items-center gap-2">
                                                <span>📍</span>
                                                {event.venue}
                                            </p>

                                            <p className="flex items-center gap-2">
                                                <span>📅</span>
                                                {new Date(
                                                    event.startsAt
                                                ).toLocaleString(undefined, {
                                                    dateStyle: "medium",
                                                    timeStyle: "short",
                                                })}
                                            </p>
                                        </div>

                                        <div className="my-5 border-t border-slate-100" />

                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-xs text-slate-400">
                                                    Tickets from
                                                </p>

                                                <p className="mt-1 text-2xl font-bold text-slate-900">
                                                    ${(lowestPrice / 100).toFixed(2)}
                                                </p>
                                            </div>

                                            <div className="text-right">
                                                <p className="text-xs text-slate-400">
                                                    Availability
                                                </p>

                                                <p className="mt-1 font-semibold text-emerald-600">
                                                    {availableTickets} tickets
                                                </p>
                                            </div>
                                        </div>

                                        <Link
                                            to={`/events/${event.id}`}
                                            className="mt-6 flex w-full items-center justify-center rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
                                        >
                                            View tickets
                                            <span className="ml-2 transition group-hover:translate-x-1">
                                                →
                                            </span>
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </main>

            {/* Footer */}
            <footer className="border-t border-slate-200 bg-white px-6 py-8">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 text-sm text-slate-400 sm:flex-row">
                    <p>
                        © {new Date().getFullYear()} Ticketly.
                    </p>
                    <p>Made for live experiences.</p>
                </div>
            </footer>
        </div>
    );
}
