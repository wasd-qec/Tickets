# Milestones

## M2 — Backend API

### Checklist
- [x] API contract ([api.md](./ticket_api/docs/api.md)) and ERD ([erd.md](./ticket_api/docs/erd.md)) in `ticket_api/docs/`
- [x] NestJS API with one module per resource (`categories`, `users`, `tickets`, `comments` — controller, service, DTOs)
- [x] Prisma schema, initial migration, and seed script with PostgreSQL 16 running in Docker ([docker-compose.yml](./docker-compose.yml))
- [x] CRUD endpoints with server-side DTO validation (`ValidationPipe`)
- [x] Correct status codes (`200`, `201`, `204`, `400`, `404`, `409`) and consistent JSON error format

### Design Explanation
**Why did you choose this relation (1-N or N-N) between two of your entities?**

I chose a **one-to-many (1-N)** relation between `Category` and `Ticket` (as well as between `Ticket` and `Comment`, and `User` and `Ticket`) instead of a many-to-many (N-N) relation. In an IT support ticketing system, each ticket belongs to a single primary category (`categoryId`) so it can be routed, filtered, and counted per category cleanly without an extra join table, while one category groups many tickets. Likewise, every comment belongs to one parent ticket (`ticketId` with `onDelete: Cascade`), and each ticket has one creator (`authorId`) and at most one assigned staff member (`assignedToId`), keeping ownership and status transitions unambiguous.
