import { pool } from "../../db";
import { AppError } from "../../utils/AppError";

const createEventIntoDB = async (organizerId: number, body: any) => {
  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      body.title.trim(),
      body.description.trim(),
      body.category.trim(),
      body.date,
      body.location.trim(),
      body.total_seats,
      body.price,
      organizerId,
    ],
  );
  return result.rows[0];
};

const getAllEventsFromDB = async (search: string) => {
  if (!search) {
    const result = await pool.query("SELECT * FROM events ORDER BY created_at DESC, id DESC");
    return result.rows;
  }
  const escaped = search.replace(/[\\%_]/g, "\\$&");
  const result = await pool.query(
    `SELECT * FROM events
     WHERE title ILIKE $1 OR description ILIKE $1
     ORDER BY created_at DESC, id DESC`,
    [`%${escaped}%`],
  );
  return result.rows;
};

const getSingleEventFromDB = async (id: number) => {
  const result = await pool.query(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );
  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }

  const { organizer_name, organizer_email, ...event } = row;
  return {
    ...event,
    organizer: {
      id: event.organizer_id,
      name: organizer_name,
      email: organizer_email,
    },
  };
};

const updateEventFromDB = async (id: number, userId: number, body: any) => {
  // 1. the event must exist (404), 2. the user must own it (403)
  const found = await pool.query("SELECT * FROM events WHERE id = $1", [id]);
  const event = found.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }
  if (event.organizer_id !== userId) {
    throw new AppError(403, "Forbidden: you can only update your own events");
  }

  // Build "SET title = $1, price = $2 ..." only for the fields that were sent.
  // The column names come from this fixed list (never from the user),
  // and the values are always passed as $1, $2 ... so SQL injection is impossible.
  const columns = ["title", "description", "category", "date", "location", "price"];
  const sets: string[] = [];
  const values: any[] = [];

  for (const column of columns) {
    if (body[column] !== undefined) {
      const value = typeof body[column] === "string" ? body[column].trim() : body[column];
      values.push(value);
      sets.push(`${column} = $${values.length}`);
    }
  }

  // Seat rule: available_seats = new total_seats - tickets already sold
  if (body.total_seats !== undefined) {
    const soldResult = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
      [id],
    );
    const sold = soldResult.rows[0].sold;
    const newAvailable = body.total_seats - sold;

    if (newAvailable < 0) {
      throw new AppError(
        400,
        `total_seats cannot be lower than the tickets already sold (${sold})`,
      );
    }

    values.push(body.total_seats);
    sets.push(`total_seats = $${values.length}`);
    values.push(newAvailable);
    sets.push(`available_seats = $${values.length}`);
  }

  values.push(id);
  const result = await pool.query(
    `UPDATE events
     SET ${sets.join(", ")}, updated_at = NOW()
     WHERE id = $${values.length}
     RETURNING *`,
    values,
  );
  return result.rows[0];
};

const deleteEventFromDB = async (id: number, userId: number) => {
  const found = await pool.query("SELECT * FROM events WHERE id = $1", [id]);
  const event = found.rows[0];
  if (!event) {
    throw new AppError(404, "Event not found");
  }
  if (event.organizer_id !== userId) {
    throw new AppError(403, "Forbidden: you can only delete your own events");
  }

  // an event with confirmed bookings cannot be deleted
  const confirmed = await pool.query(
    "SELECT COUNT(*)::int AS count FROM bookings WHERE event_id = $1 AND status = 'confirmed'",
    [id],
  );
  if (confirmed.rows[0].count > 0) {
    throw new AppError(400, "Event cannot be deleted because it has confirmed bookings");
  }

  // cancelled bookings are removed automatically (ON DELETE CASCADE)
  await pool.query("DELETE FROM events WHERE id = $1", [id]);
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventFromDB,
  deleteEventFromDB,
};
