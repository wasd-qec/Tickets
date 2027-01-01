# Prisma & PostgreSQL (`ticket_api/prisma/`)

Back to [Handbook Index](../README.md) · Prev: [Auth & Guards](./auth-and-guards.md) · Related: [Commands Cheat Sheet](../ops/commands.md)

Prisma is the ORM between NestJS and PostgreSQL. You define tables once in `prisma/schema.prisma`, version changes with SQL migrations in `prisma/migrations/`, and run type-safe queries via `PrismaService`.

---

## 1. Why Two Prisma Packages?

- **`@prisma/client` (runtime dependency):** Imported by your NestJS app (`PrismaService`, enums like `Role`, `TicketStatus`, `TicketPriority`).
- **`prisma` (devDependency):** The CLI tool used to run `migrate dev`, `migrate deploy`, `generate`, `db seed`, and `studio`.

*(Similarly, `class-validator` validates DTO decorators while `class-transformer` converts plain JSON/query strings into typed DTO class instances.)*

---

## 2. Schema Design (`prisma/schema.prisma`)

### Enums
- `Role`: `CLIENT` | `TECHNICIAN` | `ADMIN`
- `TicketStatus`: `OPEN` | `IN_PROGRESS` | `RESOLVED` | `CLOSED` | `CANCELLED`
- `TicketPriority`: `LOW` | `MEDIUM` | `HIGH`

### Models & Relations (all 1-N)
- **`User` 1-N `Ticket` (named relations):** A `Ticket` points to `User` **twice** — `authorId` (`@relation("TicketAuthor")`) and optional `assignedToId` (`@relation("TicketAssignee")`). Prisma requires explicit relation names whenever two models share more than one foreign key.
- **`Category` 1-N `Ticket`:** Chosen over N-N because each ticket belongs to one primary category (`categoryId`), avoiding a join table and keeping queue filtering/counting unambiguous.
- **`Ticket` 1-N `Comment` (`onDelete: Cascade`):** Every comment belongs strictly to one ticket thread; deleting a ticket automatically deletes all its comments at the database level.
- **`User` 1-N `Comment` (nullable `authorId`):** System audit comments (`isSystem: true`) have `authorId: null`.
- **Where is the foreign key stored?** Always on the **"many"** side (`Ticket.categoryId`, `Ticket.authorId`, `Comment.ticketId`).

### Database Indexes (`@@index`)
- `Ticket`: `@@index([status, updatedAt])` speeds up the default queue filter + sort (`WHERE status ... ORDER BY updatedAt DESC`), plus indexes on `categoryId`, `authorId`, and `assignedToId`.
- `Comment`: `@@index([ticketId, createdAt])` speeds up loading a ticket's timeline in chronological order, plus `@@index([authorId])`.

---

## 3. `USER_SELECT` & `TICKET_INCLUDE`

```ts
// src/common/selects/user-select.ts
export const USER_SELECT = {
  id: true,
  username: true,
  role: true,
  createdAt: true,
} as const;

// src/tickets/tickets.service.ts
const TICKET_INCLUDE = {
  category: true,
  author: { select: USER_SELECT },
  assignedTo: { select: USER_SELECT },
} as const;
```

- **Prevents data leaks:** `USER_SELECT` guarantees `passwordHash` never leaves the server.
- **Avoids the N+1 problem:** `include` loads related `category`, `author`, and `assignedTo` in one batched query instead of running an extra query per ticket.
- **Eliminates `getUsers()` on non-admin pages:** `TicketQueueView` and `TicketDetailView` read `t.author?.username` and `t.assignedTo?.username` straight from the ticket response, keeping `/api/users` strictly `ADMIN`-only.

---

## 4. Transactions (`prisma.$transaction`)

Used whenever multiple database operations must succeed together or read a consistent snapshot:

- **Interactive form (`TicketsService.update`):**
  Updates the ticket and inserts `isSystem: true` audit comments (`comment.createMany`) inside `prisma.$transaction(async (tx) => { ... })`. If comment creation fails, the ticket update rolls back too — no silent partial edits.
- **Array form (`TicketsService.findAll`):**
  Runs `findMany(...)` and `count({ where })` together so `data` and `total` come from the same query round.

---

## 5. `prisma.config.ts` & Migrations

- **Why `seed` is in `prisma.config.ts`:** In Prisma 6.19+, when `prisma.config.ts` exists, `npx prisma db seed` ignores `"prisma": { "seed": ... }` in `package.json` and reads `migrations.seed` from `prisma.config.ts` instead:
  ```ts
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  ```
- **`prisma/migrations/` is committed to Git** so Docker, CI, and other machines replay the exact same SQL schema.
- **Key distinction:**
  - `npx prisma migrate dev --name <name>` — generates SQL + **changes PostgreSQL** (dev only).
  - `npx prisma migrate deploy` — applies existing migrations without prompting (Docker / CI / prod).
  - `npx prisma generate` — regenerates TypeScript client code only (does **not** touch PostgreSQL).
  - `npx prisma db seed` — runs `prisma/seed.ts` (uses `upsert`, safe to re-run without duplicating rows).
  - *(Normal row CRUD at runtime never needs a migration — only table/column/enum changes do.)*
