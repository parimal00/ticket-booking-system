import { useQuery } from "@tanstack/react-query";
import { BookingService } from "../api/booking.service";

export function useBookings() {
    return useQuery({
        queryKey: ["bookings"],
        queryFn: BookingService.getBookings,
    });
}