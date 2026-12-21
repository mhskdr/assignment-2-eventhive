# EventHive – Event & Ticket Booking Platform
  
A scalable, modular REST API for managing community events, booking tickets with seat-count inventory, and role-based event organization.
  
---
  
## Links
  
| Item | Link |
| --- | --- |
| Live deployment | https://event-hive-lac-beta.vercel.app |
| Base API URL | https://event-hive-lac-beta.vercel.app/api/v1 |
| Interview video | [Question 1: JWT Authentication Flow](https://drive.google.com/file/d/1BJwfuNXYLmA2K-XrR4gkFIkjAEWEprxN/view?usp=drive_link) |
| Interview video | [Qusestion 2: Role-Based Authorization](https://drive.google.com/file/d/1kWwJAEKlDvoPyBP_lpx8oGCNXqx_9v-n/view?usp=drive_link) |
| GitHub repository | https://github.com/mhskdr/assignment-2-eventhive.git |
  
> Replace the placeholder links above before submitting.
  
---
  
## Project Overview
  
EventHive lets organizers publish events and lets any authenticated user book tickets for them.
  
- **Attendee**: register and log in, browse and search events, book tickets, view own bookings, cancel own bookings.
- **Organizer**: everything an attendee can do (except booking their own events), plus create, update, and delete their own events.
  
### Key features
  
- JWT authentication (accepts `Authorization: Bearer <token>` and `Authorization: <token>`)
- Role-based access control (`attendee`, `organizer`)
- Seat-count inventory with automatic price calculation
- Transaction-safe booking and cancellation (row locking prevents overselling)
- Seat recalculation when an organizer changes `total_seats`
- Case-insensitive event search (`ILIKE` on title and description)
- Centralized error handling with a custom `AppError` class
- Database-level integrity via `CHECK`, `UNIQUE`, `NOT NULL`, and foreign keys
  
---
  
## Tech Stack
  
| Technology | Usage |
| --- | --- |
| Node.js (LTS) | Runtime |
| TypeScript (strict mode) | Language |
| Express | Web framework (feature-based, layered: route → controller → service) |
| PostgreSQL (Neon) | Database, accessed with the native `pg` Pool driver (no ORM) |
| Raw parameterized SQL | All queries use `$1, $2, ...` placeholders |
| bcryptjs | Password hashing (10 salt rounds) |
| jsonwebtoken | JWT generation and verification |
| Custom validation middleware | Body, query and path parameter validation (`*.validation.ts` + `validate.middleware.ts`) |
| Vercel | Deployment |
  
---
  
## Project Structure
  
```text
eventhive/
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/
│   │   └── index.ts
│   ├── db/
│   │   └── index.ts              # Pool, table creation, withTransaction helper
│   ├── middleware/
│   │   ├── auth.middleware.ts    # authenticate (JWT) + authorize (role)
│   │   ├── validate.middleware.ts
│   │   ├── notFound.middleware.ts
│   │   └── error.middleware.ts
│   ├── types/
│   │   ├── index.ts              # USER_ROLE, UserRole, AuthUser
│   │   └── express.d.ts          # adds req.user to Express Request
│   ├── utils/
│   │   ├── AppError.ts
│   │   ├── sendResponse.ts
│   │   └── validation.ts         # reusable field validators
│   └── modules/
│       ├── auth/
│       │   ├── auth.route.ts
│       │   ├── auth.controller.ts
│       │   ├── auth.service.ts
│       │   └── auth.validation.ts
│       ├── event/
│       │   ├── event.route.ts
│       │   ├── event.controller.ts
│       │   ├── event.service.ts
│       │   └── event.validation.ts
│       └── booking/
│           ├── booking.route.ts
│           ├── booking.controller.ts
│           ├── booking.service.ts
│           └── booking.validation.ts
├── .env.example
├── .gitignore
├── vercel.json
├── package.json
├── tsconfig.json
├── tsup.config.ts
└── README.md
```
  
---
  
## Setup Instructions
  
### Prerequisites
  
- Node.js lts
- A PostgreSQL database (this project uses [Neon](https://neon.tech))
- npm
  
### 1. Clone and install
  
```bash
git clone https://github.com/mhskdr/assignment-2-eventhive.git
cd assignment-2-eventhive
npm i
```
  
### 2. Configure Environment Variables
  
Copy `.env.example` to `.env` in the project root and fill in your values:

```bash
cp .env.example .env
```

`.env.example`:

```env
DATABASE_URL=postgresql://USER:PASSWORD@ep-xxxx-pooler.REGION.aws.neon.tech/neondb?sslmode=require
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
PORT=4000
```
  
| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Neon PostgreSQL connection string (use the pooled host for Vercel) |
| `JWT_SECRET` | Secret used to sign and verify JWTs |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |
| `PORT` | Local server port |
  
### 3. Run the server
  
```bash
npm run dev          # development with auto-reload
npm run typecheck    # strict TypeScript check (tsc --noEmit)
npm run build        # bundle to dist/ with tsup
npm start            # run the built server (node dist/server.js)
```
  
The server is now available at `http://localhost:4000`. Tables are created automatically on startup (`CREATE TABLE IF NOT EXISTS`).
  
---
  
## Database Schema
  
### users
  
| Column | Type | Constraints |
| --- | --- | --- |
| id | SERIAL | Primary key |
| name | VARCHAR(255) | NOT NULL |
| email | VARCHAR(255) | NOT NULL, UNIQUE |
| password | VARCHAR(255) | NOT NULL (hashed) |
| role | VARCHAR(20) | NOT NULL, default `attendee`, CHECK in (`attendee`, `organizer`) |
| created_at | TIMESTAMPTZ | NOT NULL, default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL, default NOW() |
  
### events
  
| Column | Type | Constraints |
| --- | --- | --- |
| id | SERIAL | Primary key |
| title | VARCHAR(255) | NOT NULL |
| description | TEXT | NOT NULL |
| category | VARCHAR(100) | NOT NULL |
| date | TIMESTAMPTZ | NOT NULL |
| location | VARCHAR(255) | NOT NULL |
| total_seats | INTEGER | NOT NULL, CHECK > 0 |
| available_seats | INTEGER | NOT NULL, CHECK >= 0 and <= total_seats |
| price | NUMERIC(10,2) | NOT NULL, CHECK >= 0 |
| organizer_id | INTEGER | NOT NULL, FK → users(id) |
| created_at | TIMESTAMPTZ | NOT NULL, default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL, default NOW() |
  
### bookings
  
| Column | Type | Constraints |
| --- | --- | --- |
| id | SERIAL | Primary key |
| event_id | INTEGER | NOT NULL, FK → events(id) ON DELETE CASCADE |
| attendee_id | INTEGER | NOT NULL, FK → users(id) |
| tickets_booked | INTEGER | NOT NULL, CHECK > 0 |
| total_price | NUMERIC(10,2) | NOT NULL, CHECK >= 0 |
| status | VARCHAR(20) | NOT NULL, default `confirmed`, CHECK in (`confirmed`, `cancelled`) |
| created_at | TIMESTAMPTZ | NOT NULL, default NOW() |
| updated_at | TIMESTAMPTZ | NOT NULL, default NOW() |
  
---
  
## Authentication
  
Protected endpoints require a JWT in the `Authorization` header. Both formats are accepted:
  
```json
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```
  
- JWT payload: `{ "id": <user id>, "role": "<role>" }`
- Missing, malformed, expired, or invalid token → `401`
- Valid token but wrong role → `403`
- For `:id` endpoints, existence is checked first (`404`), then ownership/permission (`403`).
  
---
  
## Response Format
  
**Success**
  
```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```
  
**Error**
  
```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```
  
The `errors` array is optional for business-rule failures. Stack traces and raw SQL errors are never exposed.
  
### HTTP status codes
  
| Code | Meaning |
| --- | --- |
| 200 | Successful GET, PATCH, DELETE |
| 201 | Resource created |
| 400 | Validation failure, insufficient seats, event already passed, `total_seats` below tickets sold, deletion blocked by confirmed bookings |
| 401 | Missing, expired, or invalid token |
| 403 | Insufficient role, organizer booking own event, or resource owned by another user |
| 404 | Resource not found |
| 409 | Duplicate email, or booking already cancelled |
| 500 | Unexpected server or database failure |
  
---
  
## API Endpoints (10)
  
Base path: `https://event-hive-lac-beta.vercel.app`
  
| # | Method | Endpoint | Access |
| --- | --- | --- | --- |
| 1 | POST | `/api/v1/auth/signup` | Public |
| 2 | POST | `/api/v1/auth/login` | Public |
| 3 | POST | `/api/v1/events` | Organizer |
| 4 | GET | `/api/v1/events` | Public |
| 5 | GET | `/api/v1/events/:id` | Public |
| 6 | PATCH | `/api/v1/events/:id` | Organizer (owner) |
| 7 | DELETE | `/api/v1/events/:id` | Organizer (owner) |
| 8 | POST | `/api/v1/bookings` | Attendee or organizer |
| 9 | GET | `/api/v1/bookings` | Any authenticated user |
| 10 | PATCH | `/api/v1/bookings/:id/cancel` | Booking owner |
  
---
  
### 1. User Registration
  
`POST /api/v1/auth/signup` · Public
  
#### Request body

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| name | string | Yes | |
| email | string | Yes | Valid, unique email |
| password | string | Yes | Minimum 6 characters |
| role | string | No | `attendee` (default) or `organizer` |
  
```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```
  
**Success: 201 Created**
  
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```
  
**Errors:** `400` validation failure · `409` email already registered
  
---
  
### 2. User Login
  
`POST /api/v1/auth/login` · Public
  
```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```
  
#### Success: 200 OK
  
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```
  
**Errors:** `400` validation failure · `401` invalid email or password (same message for both cases)
  
---
  
### 3. Create Event
  
`POST /api/v1/events` · Organizer only
  
**Headers:** `Authorization: Bearer <JWT_TOKEN>`
  
| Field | Type | Rules |
| --- | --- | --- |
| title | string | Required |
| description | string | Required |
| category | string | Required |
| date | string (ISO 8601) | Required |
| location | string | Required |
| total_seats | integer | Required, greater than 0 |
| price | number | Required, 0 or greater, 2 decimals |
  
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```
  
**Success: 201 Created**
  
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
  
`organizer_id` is taken from the JWT (`req.user.id`), never from the body. `available_seats` starts equal to `total_seats`.
  
**Errors:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer
  
---
  
### 4. Get All Events
  
`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript` · Public
  
| Query param | Required | Description |
| --- | --- | --- |
| search | No | Case-insensitive partial match on title or description |
  
Results are ordered by `created_at` descending (newest first).
  
**Success: 200 OK**
  
```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```
  
An empty result returns `200` with `"data": []`.
  
---
  
### 5. Get Single Event
  
`GET /api/v1/events/:id` · Public
  
#### Success: 200 OK
  
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
  
**Errors:** `400` invalid id · `404` event not found
  
---
  
### 6. Update Event
  
`PATCH /api/v1/events/:id` · Organizer who created the event
  
**Headers:** `Authorization: Bearer <JWT_TOKEN>`
  
**Updatable fields** (at least one required): `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.
  
```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```
  
**Business rules**
  
- Only the fields present in the body are changed.
- When `total_seats` is updated: `available_seats = new_total_seats - confirmed_tickets_sold`. If the result is negative, the request is rejected with `400`.
- If `total_seats` is not in the body, `available_seats` is unchanged.
- Changing `price` affects only future bookings; existing bookings keep their `total_price`.
- Example: 50 seats with 10 sold, updated to 60 total → `available_seats = 50`.
  
#### Success: 200 OK
  
```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```
  
**Errors:** `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found
  
---
  
### 7. Delete Event
  
`DELETE /api/v1/events/:id` · Organizer who created the event
  
**Headers:** `Authorization: Bearer <JWT_TOKEN>`
  
**Business rule:** if the event has any booking with status `confirmed`, deletion is refused with `400`. Otherwise the event is deleted, and any remaining `cancelled` bookings are removed with it (cascade).
  
#### Success: 200 OK
  
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```
  
**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found
  
---
  
### 8. Book Event Tickets
  
`POST /api/v1/bookings` · Attendee or organizer
  
**Headers:** `Authorization: Bearer <JWT_TOKEN>`
  
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```
  
#### Business rules (in order)
  
1. Event not found → `404`
2. Event's `organizer_id` equals `req.user.id` → `403`
3. Event date has passed → `400`
4. `available_seats < tickets_booked` → `400` (insufficient seats)
5. `total_price = event.price * tickets_booked`
6. Decrement `available_seats` and insert the booking with status `confirmed` (single transaction)
  
#### Success: 201 Created
  
```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```
  
**Errors:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found
  
---
  
### 9. Get User Bookings
  
`GET /api/v1/bookings` · Any authenticated user
  
**Headers:** `Authorization: Bearer <JWT_TOKEN>`

Returns only the bookings of the authenticated user, newest first.
  
#### Success: 200 OK

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```
  
An empty list returns `200` with `"data": []`.
  
**Errors:** `401` missing/invalid token
  
---
  
### 10. Cancel Booking
  
`PATCH /api/v1/bookings/:id/cancel` · Owner of the booking
  
**Headers:** `Authorization: Bearer <JWT_TOKEN>`
  
#### Business rules (in order)
  
1. Booking not found → `404`; booking belongs to another user → `403`
2. Already `cancelled` → `409`
3. Event date has passed → `400`
4. Set status to `cancelled` and add `tickets_booked` back to the event's `available_seats` (single transaction)
  
#### Success: 200 OK
  
```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```
  
**Errors:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled
  
---
  
## Deployment (Vercel)
  
1. Push the repository to GitHub.
2. Import the repo in Vercel.
3. Add `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `PORT` under **Project → Settings → Environment Variables**.
4. Node.js 22.x is selected through `engines` in `package.json`.
5. Set the build command to `npm run build` (it bundles `src/server.ts` into `dist/server.js`).
6. Deploy. `vercel.json` routes every request to `dist/server.js`, which exports the Express app (it only calls `listen` when not running on Vercel).
  
---
  
## Testing with Postman
  
1. Create an environment with `baseUrl`, `organizerToken`, `attendeeToken`, `eventId`, and `bookingId`.
2. Run the requests in this order: signup (organizer and attendee) → login (save tokens) → create event → get events → get event → book tickets → update event → get bookings → cancel booking → delete event.
3. Verify the error cases: duplicate email (409), wrong role (403), missing token (401), invalid id (400), unknown id (404), overbooking (400), and double cancel (409).
  
---
  
## Author
  
**mhskdr** · mobarakhosen096@gmail.com · [GitHub](https://github.com/mhskdr)