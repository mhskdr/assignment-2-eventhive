import { AppError } from "./AppError";

type FieldError = { field: string; message: string };

// ---------- small helper checks ----------
const isText = (v: unknown) => typeof v === "string" && v.trim() !== "";

const isWholeNumber = (v: unknown, min: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= 2147483647;

const isPrice = (v: unknown) =>
  typeof v === "number" && v >= 0 && v <= 99999999.99;

// must look like 2026-12-10 or 2026-12-10T10:00:00.000Z
const isDate = (v: unknown) =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}/.test(v.trim()) &&
  !Number.isNaN(new Date(v).getTime());

const isEmail = (v: unknown) =>
  typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

const throwIfErrors = (errors: FieldError[]) => {
  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }
};

// ---------- path parameter ----------
// "5" -> 5      "abc", "0", "-1", "1.5" -> 400 error
export const parseId = (value: unknown): number => {
  if (typeof value !== "string" || !/^[1-9]\d{0,9}$/.test(value)) {
    throw new AppError(400, "Validation Error", [
      { field: "id", message: "Must be a positive integer" },
    ]);
  }
  const id = Number(value);
  if (id > 2147483647) {
    throw new AppError(400, "Validation Error", [
      { field: "id", message: "Must be a positive integer" },
    ]);
  }
  return id;
};

// ---------- auth ----------
export const validateSignup = (body: any) => {
  const data = body ?? {};
  const errors: FieldError[] = [];

  if (!isText(data.name)) {
    errors.push({ field: "name", message: "Name is required" });
  }
  if (!isEmail(data.email)) {
    errors.push({ field: "email", message: "A valid email is required" });
  }
  if (
    typeof data.password !== "string" ||
    data.password.length < 6 ||
    data.password.length > 72
  ) {
    errors.push({
      field: "password",
      message: "Password must be 6 to 72 characters",
    });
  }
  
  if (
    data.role !== undefined &&
    data.role !== "attendee" &&
    data.role !== "organizer"
  ) {
    errors.push({
      field: "role",
      message: "Must be either 'attendee' or 'organizer'",
    });
  }

  throwIfErrors(errors);
};

export const validateLogin = (body: any) => {
  const data = body ?? {};
  const errors: FieldError[] = [];

  if (!isEmail(data.email)) {
    errors.push({ field: "email", message: "A valid email is required" });
  }
  if (typeof data.password !== "string" || data.password === "") {
    errors.push({ field: "password", message: "Password is required" });
  }

  throwIfErrors(errors);
};

// ---------- events ----------

export const validateEvent = (body: any, isUpdate = false) => {
  const data = body ?? {};
  const errors: FieldError[] = [];
  let sentFields = 0;

  const check = (field: string, isOk: (v: unknown) => boolean, message: string) => {
    const value = data[field];
    if (value === undefined) {
      if (!isUpdate) errors.push({ field, message: "Required" });
      return;
    }
    sentFields++;
    if (!isOk(value)) errors.push({ field, message });
  };

  check("title", isText, "Must be a non-empty text");
  check("description", isText, "Must be a non-empty text");
  check("category", isText, "Must be a non-empty text");
  check("date", isDate, "Must be a valid ISO date, e.g. 2026-12-10T10:00:00.000Z");
  check("location", isText, "Must be a non-empty text");
  check("total_seats", (v) => isWholeNumber(v, 1), "Must be a whole number of at least 1");
  check("price", isPrice, "Must be a number of 0 or greater");

  if (isUpdate && sentFields === 0) {
    errors.push({
      field: "body",
      message:
        "Send at least one of: title, description, category, date, location, total_seats, price",
    });
  }

  throwIfErrors(errors);
};

// ---------- bookings ----------
export const validateBooking = (body: any) => {
  const data = body ?? {};
  const errors: FieldError[] = [];

  if (!isWholeNumber(data.event_id, 1)) {
    errors.push({ field: "event_id", message: "Must be a whole number of at least 1" });
  }
  if (!isWholeNumber(data.tickets_booked, 1)) {
    errors.push({ field: "tickets_booked", message: "Must be at least 1" });
  }

  throwIfErrors(errors);
};
