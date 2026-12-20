import { pool } from "../../db";
import { AppError } from "../../utils/AppError";

const createBookingIntoDB = async (userId: number, body: any) => {
  const { event_id, tickets_booked } = body;

  const found = await pool.query("SELECT * FROM events WHERE id = $1", [event_id]);
  const event = found.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (event.organizer_id === userId) {
    throw new AppError(403, "Organizers cannot book tickets for their own events");
  }

  if (new Date(event.date).getTime() <= Date.now()) {
    throw new AppError(400, "Cannot book an event that has already passed");
  }

  if (event.available_seats < tickets_booked) {
    throw new AppError(400, "Insufficient available seats for this event");
  }

  const taken = await pool.query(
    `UPDATE events
     SET available_seats = available_seats - $1, updated_at = NOW()
     WHERE id = $2 AND available_seats >= $1`,
    [tickets_booked, event_id],
  );
  if (taken.rowCount === 0) {
    throw new AppError(400, "Insufficient available seats for this event");
  }

  const totalPrice = (Number(event.price) * tickets_booked).toFixed(2);
  const result = await pool.query(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
     VALUES ($1, $2, $3, $4, 'confirmed')
     RETURNING *`,
    [event_id, userId, tickets_booked, totalPrice],
  );
  return result.rows[0];
};

const getBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title, e.date, e.location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.title,
      date: row.date,
      location: row.location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBookingFromDB = async (bookingId: number, userId: number) => {

  const found = await pool.query("SELECT * FROM bookings WHERE id = $1", [bookingId]);
  const booking = found.rows[0];
  if (!booking) {
    throw new AppError(404, "Booking not found");
  }
  if (booking.attendee_id !== userId) {
    throw new AppError(403, "Forbidden: you can only cancel your own bookings");
  }

  if (booking.status === "cancelled") {
    throw new AppError(409, "Booking is already cancelled");
  }

  const eventResult = await pool.query("SELECT date FROM events WHERE id = $1", [booking.event_id]);
  if (new Date(eventResult.rows[0].date).getTime() <= Date.now()) {
    throw new AppError(400, "Booking cannot be cancelled because the event has already started");
  }

  const result = await pool.query(
    `UPDATE bookings
     SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1 AND status = 'confirmed'
     RETURNING *`,
    [bookingId],
  );
  if (result.rowCount === 0) {
    throw new AppError(409, "Booking is already cancelled");
  }

  await pool.query(
    `UPDATE events
     SET available_seats = available_seats + $1, updated_at = NOW()
     WHERE id = $2`,
    [booking.tickets_booked, booking.event_id],
  );

  return result.rows[0];
};

export const bookingService = {
  createBookingIntoDB,
  getBookingsFromDB,
  cancelBookingFromDB,
};
