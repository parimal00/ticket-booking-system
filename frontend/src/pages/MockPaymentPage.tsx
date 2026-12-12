
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../components/layout/Header";
import { useProcessPayment } from "../hooks/use-process-payment";

const MockPaymentPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const processPayment = useProcessPayment();

    const { booking, event } = location.state ?? {};

    if (!booking || !event) {
        navigate("/", { replace: true });
        return null;
    }

    const formatPrice = (cents: number) =>
        new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
        }).format(cents / 100);

    const handlePayment = () => {
        processPayment.mutate(
            { bookingId: booking.id },
            {
                onSuccess: (finalizedBooking) => {
                    navigate("/booking/result", {
                        state: {
                            booking: finalizedBooking,
                            event,
                        },
                    });
                },
            },
        );
    };

    return (
        <>
            <Header />

            <main className="min-h-screen bg-gray-50 px-4 py-10">
                <div className="mx-auto max-w-5xl">
                    <h1 className="mb-2 text-3xl font-bold text-gray-900">
                        Complete your payment
                    </h1>

                    <p className="mb-8 text-gray-500">
                        Your tickets are reserved. Complete payment to confirm your booking.
                    </p>

                    <div className="grid gap-8 md:grid-cols-3">
                        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm md:col-span-2">
                            <h2 className="mb-6 text-xl font-semibold text-gray-900">
                                Mock Payment
                            </h2>

                            <div className="mb-6 rounded-lg bg-blue-50 p-4">
                                <p className="font-medium text-blue-900">
                                    Test payment environment
                                </p>
                                <p className="mt-1 text-sm text-blue-700">
                                    No real payment will be processed. Choose an outcome
                                    below to simulate the payment.
                                </p>
                            </div>

                            <div className="space-y-3">
                                <button
                                    onClick={() => handlePayment()}
                                    className="w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
                                >
                                    Pay Now — {formatPrice(booking.totalAmountCents)}
                                </button>

                                <button
                                    onClick={() => navigate("/")}
                                    className="w-full rounded-lg px-5 py-3 font-medium text-gray-600 transition hover:bg-gray-100"
                                >
                                    Cancel Payment
                                </button>
                            </div>
                        </section>

                        <aside className="h-fit rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                            <h2 className="mb-4 text-lg font-semibold text-gray-900">
                                Booking Summary
                            </h2>

                            <h3 className="font-medium text-gray-800">
                                {event.name}
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                {event.venue}
                            </p>

                            <div className="my-5 border-t border-gray-200" />

                            <div className="space-y-3">
                                {booking.items.map((item: any) => (
                                    <div
                                        key={item.ticketTierId}
                                        className="flex justify-between gap-3 text-sm"
                                    >
                                        <div>
                                            <p className="font-medium text-gray-800">
                                                {item.ticketTierName}
                                            </p>
                                            <p className="text-gray-500">
                                                Qty: {item.quantity}
                                            </p>
                                        </div>

                                        <p className="font-medium text-gray-800">
                                            {formatPrice(item.subtotalCents)}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="my-5 border-t border-gray-200" />

                            <div className="flex justify-between font-semibold text-gray-900">
                                <span>Total</span>
                                <span>
                                    {formatPrice(booking.totalAmountCents)}
                                </span>
                            </div>

                            <p className="mt-4 text-xs text-gray-400">
                                Booking #{booking.id}
                            </p>
                        </aside>
                    </div>
                </div>
            </main>
        </>
    );
};

export default MockPaymentPage;
