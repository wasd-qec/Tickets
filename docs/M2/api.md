# API Contract — HelpDesk Ticketing API (M2)

Base URL: `http://localhost:3000/api` (global prefix `/api`).  
Note: Auth/role guards are added in M3; in M2 all endpoints are open and the "Who can call" column documents intended role access.

## Endpoints

| Method | Path | Who can call | Request body | Success | Errors |
|---|---|---|---|---|---|
| GET | `/api/categories` | Anyone (M3: authenticated) | — | `200 Category[]` (includes `_count.tickets`) | — |
| GET | `/api/categories/:id` | Anyone (M3: authenticated) | — | `200 Category` (includes `_count.tickets`) | `400, 404` |
| POST | `/api/categories` | Admin | `{ name, description? }` | `201 Category` | `400, 409` |
| PATCH | `/api/categories/:id` | Admin | `{ name?, description? }` | `200 Category` | `400, 404, 409` |
| DELETE | `/api/categories/:id` | Admin | — | `204` | `400, 404, 409` |
| GET | `/api/users` | Admin | — | `200 User[]` (`passwordHash` omitted) | — |
| GET | `/api/users/:id` | Admin | — | `200 User` | `400, 404` |
| POST | `/api/users` | Public / Admin | `{ username, password, role? }` | `201 User` | `400, 409` |
| PATCH | `/api/users/:id` | Admin | `{ username?, role? }` | `200 User` | `400, 404, 409` |
| DELETE | `/api/users/:id` | Admin | — | `204` | `400, 404` |
| GET | `/api/tickets?status=&priority=&categoryId=&authorId=&assignedToId=&search=&page=&limit=` | Authenticated | — | `200 Ticket[]` (includes `category`, `author`, `assignedTo`) | `400` |
| GET | `/api/tickets/:id` | Ticket Owner, Technician, Admin | — | `200 Ticket` (includes `category`, `author`, `assignedTo`) | `400, 404` |
| POST | `/api/tickets` | Client, Technician, Admin | `{ title, description?, priority?, categoryId, authorId }` | `201 Ticket` | `400, 404` |
| PATCH | `/api/tickets/:id` | Ticket Owner, Technician, Admin | `{ title?, description?, priority?, status?, categoryId?, assignedToId? }` | `200 Ticket` (logs system `Comment` on category, assignee, priority, or status change) | `400, 404` |
| DELETE | `/api/tickets/:id` | Admin | — | `204` (cascades to comments) | `400, 404` |
| GET | `/api/comments?ticketId=<id>` | Ticket Owner, Technician, Admin | — | `200 Comment[]` (ordered by `createdAt asc`, includes `author`) | `400, 404` |
| POST | `/api/comments` | Ticket Owner, Technician, Admin (only if ticket is not `CLOSED` or `CANCELLED`) | `{ ticketId, authorId, content }` | `201 Comment` (`isSystem: false`, includes `author`) | `400, 404` |
| DELETE | `/api/comments/:id` | Comment Owner, Admin (non-system comments only) | — | `204` | `400, 404` |

## Validation Rules (DTOs)
Global `ValidationPipe` runs with `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`.

- **Category**: `name` non-empty string (max 100, unique); `description` optional string (max 500). Cannot delete a category that still has tickets (`409 Conflict`).
- **User**: `username` non-empty string (3–50 chars, unique); `password` string (6–100 chars); `role` optional enum `CLIENT | TECHNICIAN | ADMIN` (default `CLIENT`).
- **Ticket**: `title` non-empty string (max 200); `description` optional string (max 5000); `priority` optional enum `LOW | MEDIUM | HIGH` (default `MEDIUM`); `status` enum `OPEN | IN_PROGRESS | RESOLVED | CLOSED | CANCELLED` (default `OPEN`); `categoryId` & `authorId` positive integers; `assignedToId` positive integer or `null`; `limit` 1–100.
- **Comment**: `ticketId` & `authorId` positive integers; `content` non-empty string (max 5000). Comments cannot be added to `CLOSED` or `CANCELLED` tickets (`400 Bad Request`), and `isSystem` comments cannot be deleted (`400 Bad Request`).

## Error Format (All Endpoints)

All HTTP and Prisma errors return a consistent JSON shape (`ValidationPipe`, NestJS `HttpException`, and `PrismaExceptionFilter`):

```json
{
  "statusCode": 400,
  "message": [
    "title should not be empty",
    "priority must be one of the following values: LOW, MEDIUM, HIGH"
  ],
  "error": "Bad Request"
}
```

Single-message error example (`404 Not Found` / `409 Conflict`):

```json
{
  "statusCode": 404,
  "message": "Ticket #999 not found",
  "error": "Not Found"
}
```
