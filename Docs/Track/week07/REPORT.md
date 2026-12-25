# Week 7 — Project Report (M2 Backend API)

## What Was Asked (W07 Practice Handout — Part D)

1. Draw the ERD in `docs/` (boxes, keys, 1-N / N-N lines), with at least 3 related entities.
2. Write `schema.prisma`, run `prisma migrate dev`, and write a seed script with realistic data.
3. Replace in-memory services with Prisma, keeping routes and status codes from the API contract.
4. Use a transaction wherever two writes must succeed or fail together.
5. Document database setup, migrate, seed, and run commands.

## What We Built (HelpDesk Ticketing)

- **ERD & API contract:** `Docs/M2/erd.md` and `Docs/M2/api.md` covering `User`, `Category`, `Ticket`, and `Comment` (all 1-N relations; `Comment` cascades on ticket delete).
- **Schema, migrations & seed:** `ticket_api/prisma/schema.prisma`, migrations under `ticket_api/prisma/migrations/`, and `ticket_api/prisma/seed.ts` (seeded via `npx prisma db seed`).
- **Prisma services:** `CategoriesModule`, `UsersModule`, `TicketsModule`, and `CommentsModule` wired through global `PrismaModule` / `PrismaService`, with `PrismaExceptionFilter` mapping `P2002` (`409`), `P2025` (`404`), and `P2003` (`400`).
- **Transactions:** `TicketsService.update()` wraps updating the ticket and inserting `isSystem: true` audit comments inside `prisma.$transaction(...)`.
