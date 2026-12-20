import { Router } from "express";
import auth from "../../middleware/auth.middleware";
import { bookingController } from "./booking.controller";

const router = Router();

// /api/v1/bookings
router.post("/", auth(), bookingController.createBooking);
router.get("/", auth(), bookingController.getMyBookings);
router.patch("/:id/cancel", auth(), bookingController.cancelBooking);

export const bookingRoute = router;
