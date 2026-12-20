import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { parseId, validateBooking } from "../../utils/validation";
import { bookingService } from "./booking.service";


const createBooking = async (req: Request, res: Response) => {
  validateBooking(req.body);
  const result = await bookingService.createBookingIntoDB(req.user!.id, req.body);
  sendResponse(res, 201, "Tickets booked successfully", result);
};

const getMyBookings = async (req: Request, res: Response) => {
  const result = await bookingService.getBookingsFromDB(req.user!.id);
  sendResponse(res, 200, "Bookings retrieved successfully", result);
};

const cancelBooking = async (req: Request, res: Response) => {
  const id = parseId(req.params["id"]);
  const result = await bookingService.cancelBookingFromDB(id, req.user!.id);
  sendResponse(res, 200, "Booking cancelled successfully", result);
};

export const bookingController = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
