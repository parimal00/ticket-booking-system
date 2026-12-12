import express from "express";
import cors from "cors";
import eventRoutes from "./routes/event.routes.js";
import bookingRoutes from "./routes/booking.routes.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { mockAuth } from "./middlewares/mock-auth.middleware.js";
const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "Ticket Booking API is running",
  });
});

//adding user in each request
app.use("/api", mockAuth);

app.use("/api/events", eventRoutes);
app.use("/api/bookings", bookingRoutes);

app.use(errorMiddleware);

export default app;