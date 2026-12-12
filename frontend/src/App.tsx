
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from "react-router-dom";

import EventListPage from "./pages/EventListPage";
import EventDetailsPage from "./pages/EventDetailsPage";
import CheckoutPage from "./pages/CheckoutPage";
import BookingResultPage from "./pages/BookingResultPage";
import MyBookingsPage from "./pages/MyBookingPage";
import MockPaymentPage from "./pages/MockPaymentPage";

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<EventListPage />} />
                <Route
                    path="/events/:id"
                    element={<EventDetailsPage />}
                />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/booking/result" element={<BookingResultPage />} />
                <Route path="/bookings" element={<MyBookingsPage />} />
                <Route path="/payment" element={<MockPaymentPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
