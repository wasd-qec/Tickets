# Week 6 — Project Report (API Contract)

## What Was Asked (W06 Practice Handout — Part D)

1. Write `docs/api-contract.md` for our own project covering:
   - Every resource and its fields (type, length/range, required or optional).
   - One table row per endpoint: HTTP method, path, request body, success status, error statuses.
   - Which routes require login and which roles are allowed.
2. Explain how NestJS `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`) protects the endpoints.

---

## What We Answered / API Contract (HelpDesk Ticketing)

Base URL: `/api` (via NestJS `app.setGlobalPrefix('api')`), CORS origin `http://localhost:5173`.

### 1. Resources & Field Constraints

#### `User`
- `id`: `Int`, auto-increment primary key (read-only)
- `username`: `String`, 3–50 chars, pattern `/^[a-zA-Z0-9_]+$/`, unique, required
- `password`: `String`, 6–100 chars, required on register/create (write-only input; stored as `passwordHash` and never returned)
- `role`: `Role` (`CLIENT` | `TECHNICIAN` | `ADMIN`), optional on Admin create (defaults to `CLIENT`; forced to `CLIENT` on self-register)
- `createdAt`: `DateTime` (ISO 8601), auto-generated

#### `Category`
- `id`: `Int`, auto-increment primary key (read-only)
- `name`: `String`, 1–100 chars, unique, required
- `description`: `String`, max 500 chars, optional
- `_count.tickets`: `Int`, active ticket count (`OPEN`, `IN_PROGRESS`, `RESOLVED`), read-only

#### `Ticket`
- `id`: `Int`, auto-increment primary key (read-only)
- `title`: `String`, 1–200 chars, required
- `description`: `String`, max 5000 chars, optional
- `status`: `TicketStatus` (`OPEN` | `IN_PROGRESS` | `RESOLVED` | `CLOSED` | `CANCELLED`), defaults to `OPEN`
- `priority`: `TicketPriority` (`LOW` | `MEDIUM` | `HIGH`), defaults to `MEDIUM`
- `categoryId`: `Int` (`>= 1`), required
- `authorId`: `Int` (`>= 1`), required (derived from JWT `currentUser.id` in M3)
- `assignedToId`: `Int` (`>= 1`) or `null`, optional
- `closedAt`: `DateTime` or `null`, server-managed
- `createdAt`, `updatedAt`: `DateTime`, auto-managed

#### `Comment`
- `id`: `Int`, auto-increment primary key (read-only)
- `ticketId`: `Int` (`>= 1`), required
- `authorId`: `Int` or `null` (for system comments), derived from JWT `currentUser.id` in M3
- `content`: `String`, 1–5000 chars, required
- `isSystem`: `Boolean`, server-managed (default `false`)
- `createdAt`: `DateTime`, auto-generated

### 2. Endpoints Table

| Method | Path | Request Body / Query | Success | Error Statuses | Auth / Role |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | `{ username, password }` | `201` | `400, 409` | Public |
| `POST` | `/api/auth/login` | `{ username, password }` | `200` | `400, 401` | Public |
| `GET` | `/api/auth/me` | — | `200` | `401` | Any logged-in |
| `GET` | `/api/categories` | — | `200` | `401` | Any logged-in |
| `GET` | `/api/categories/:id` | — | `200` | `400, 401, 404` | Any logged-in |
| `POST` | `/api/categories` | `{ name, description? }` | `201` | `400, 401, 403, 409` | `ADMIN` |
| `PATCH` | `/api/categories/:id` | `{ name?, description? }` | `200` | `400, 401, 403, 404, 409` | `ADMIN` |
| `DELETE` | `/api/categories/:id` | — | `204` | `400, 401, 403, 404, 409` | `ADMIN` |
| `GET` | `/api/users` | — | `200` | `401, 403` | `ADMIN` |
| `GET` | `/api/users/:id` | — | `200` | `400, 401, 403, 404` | `ADMIN` |
| `POST` | `/api/users` | `{ username, password, role? }` | `201` | `400, 401, 403, 409` | `ADMIN` |
| `PATCH` | `/api/users/:id` | `{ username?, role? }` | `200` | `400, 401, 403, 404, 409` | `ADMIN` |
| `DELETE` | `/api/users/:id` | — | `204` | `400, 401, 403, 404, 409` | `ADMIN` |
| `GET` | `/api/tickets` | `?status&priority&categoryId&authorId&assignedToId&search&page&limit` (cap 100) | `200` | `400, 401` | Any logged-in (`CLIENT` scoped to own) |
| `GET` | `/api/tickets/:id` | — | `200` | `400, 401, 403, 404` | Staff or ticket author |
| `POST` | `/api/tickets` | `{ title, description?, priority?, categoryId }` | `201` | `400, 401, 404` | Any logged-in |
| `PATCH` | `/api/tickets/:id` | `{ title?, description?, priority?, status?, categoryId?, assignedToId? }` | `200` | `400, 401, 403, 404` | Role + ownership rules |
| `DELETE` | `/api/tickets/:id` | — | `204` | `400, 401, 403, 404` | `ADMIN` |
| `GET` | `/api/comments?ticketId=:id` | `?ticketId` | `200` | `400, 401, 403, 404` | Staff or ticket author |
| `POST` | `/api/comments` | `{ ticketId, content }` | `201` | `400, 401, 403, 404` | Active ticket + role/ownership |
| `DELETE` | `/api/comments/:id` | — | `204` | `400, 401, 403, 404` | `ADMIN` (non-system only) |

### 3. Consistent Error JSON

All errors follow NestJS's standard format (via `HttpException` and `PrismaExceptionFilter`):

```json
{
  "statusCode": 400,
  "message": "...",
  "error": "Bad Request"
}
```

### 4. `ValidationPipe` Configuration (`main.ts`)

Registered globally in `ticket_api/src/main.ts` with `{ whitelist: true, forbidNonWhitelisted: true, transform: true }`:
- **`whitelist: true`**: Strips any property not decorated on the target DTO.
- **`forbidNonWhitelisted: true`**: Rejects requests containing unknown fields with `400 Bad Request` instead of silently ignoring them (preventing mass-assignment attempts such as sending `isSystem: true` or `role: "ADMIN"`).
- **`transform: true`**: Automatically converts incoming payloads and query strings (like `page`, `limit`, `categoryId`) into typed DTO instances and numbers before validation runs.
