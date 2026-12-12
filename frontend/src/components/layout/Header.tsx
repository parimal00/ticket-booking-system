
import { Link, NavLink } from "react-router-dom";
import { Ticket } from "lucide-react";

export default function Header() {
    return (
        <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
                <Link to="/" className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
                        <Ticket size={20} />
                    </div>

                    <span className="text-xl font-bold tracking-tight text-slate-900">
                        Ticketly
                    </span>
                </Link>

                <nav className="flex items-center gap-6">
                    <NavLink
                        to="/"
                        end
                        className={({ isActive }) =>
                            `text-sm font-medium transition ${
                                isActive
                                    ? "text-indigo-600"
                                    : "text-slate-600 hover:text-indigo-600"
                            }`
                        }
                    >
                        Events
                    </NavLink>

                    <NavLink
                        to="/bookings"
                        className={({ isActive }) =>
                            `flex items-center gap-2 text-sm font-medium transition ${
                                isActive
                                    ? "text-indigo-600"
                                    : "text-slate-600 hover:text-indigo-600"
                            }`
                        }
                    >
                        <Ticket size={17} />
                        My Bookings
                    </NavLink>
                </nav>
            </div>
        </header>
    );
}
