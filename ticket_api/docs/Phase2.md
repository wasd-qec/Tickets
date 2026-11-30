# Phase 2 — M2 Backend API (NestJS + Prisma + PostgreSQL in Docker)

A focused roadmap to finish **Milestone 2 (Week 7)** of [Project Guideline.pdf](../../ticket_web/Docs/Project%20Guideline.pdf) in `ticket_api/`. Auth, guards, frontend integration, Swagger/tests, and full-stack deployment live in [Phase3.md](./Phase3.md).

---

## Scope & Current Starting Point

**M2 Goal:** A working NestJS REST API backed by PostgreSQL running in Docker via Prisma ORM, with documented contracts/ERD, CRUD endpoints for all core entities, DTO validation, standard HTTP status codes, and consistent JSON errors.

**Current `ticket_api/` state:**
- **Framework & runtime:** NestJS 12 (`@nestjs/common` ^12), ESM (`"type": "module"` in `package.json`, `"module": "nodenext"` in `tsconfig.json`).
  - *Important ESM rule:* All relative TypeScript imports must use `.js` extensions (for example, `import { PrismaService } from './prisma.service.js'`), matching `src/main.ts` and `src/app.module.ts`.
- **Tooling:** TypeScript 6 (`strict: true`), `oxlint --type-aware` (`npm run lint`), Vitest 4 (`npm test`, `npm run test:e2e`).
- **Existing source files:** Only NestJS starter files (`src/main.ts`, `src/app.module.ts`, `src/app.controller.ts`, `src/app.service.ts`). No `prisma/`, `docs/`, `docker-compose.yml`, or resource modules exist yet.

---

## Step 1 — M2 Design Docs (Write Before Code)

Create these two files in `ticket_api/docs/` before writing controllers or schemas:

### 1.1 API Contract (`ticket_api/docs/api.md`)
Follow **Appendix B** of the guideline (one row per endpoint):

```markdown
| Method | Path | Who can call | Request body | Success | Errors |
|---|---|---|---|---|---|
| GET | /api/categories | public (M2) / logged in (M3) | - | 200 Category[] | 401 |
| GET | /api/categories/:id | public (M2) / logged in (M3) | - | 200 Category | 400, 404 |
| POST | /api/categories | public (M2) / admin (M3) | { name, description? } | 201 Category | 400, 409 |
| PATCH | /api/categories/:id | public (M2) / admin (M3) | { name?, description? } | 200 Category | 400, 404, 409 |
| DELETE | /api/categories/:id | public (M2) / admin (M3) | - | 204 | 400, 404, 409 |
```

Include the same table rows for `/api/users`, `/api/tickets`, and `/api/comments`, plus the standard error JSON format:

```json
{
  "statusCode": 400,
  "message": ["title should not be empty"],
  "error": "Bad Request"
}
```

### 1.2 Entity Relationship Diagram (`ticket_api/docs/erd.md`)
Document the 4 models and their relationships using a Mermaid `erDiagram`:
- `User` **1 — N** `Ticket` (`authoredTickets` via `authorId`, `assignedTickets` via `assignedToId`)
- `Category` **1 — N** `Ticket` (`tickets` via `categoryId`)
- `Ticket` **1 — N** `Comment` (`comments` via `ticketId`, cascade delete)
- `User` **1 — N** `Comment` (`comments` via `authorId`, optional for system events)

---

## Step 2 — PostgreSQL 16 in Docker & Environment Config

### 2.1 Root `docker-compose.yml`
Create `docker-compose.yml` at the repository root (`Ticketing/docker-compose.yml`) for the PostgreSQL container:

```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: ticketing_postgres
    restart: unless-stopped
    environment:
      POSTGRES_USER: helpdesk
      POSTGRES_PASSWORD: password123
      POSTGRES_DB: helpdesk_db
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U helpdesk -d helpdesk_db"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  pgdata:
```

### 2.2 Environment Files (`ticket_api/.env.example` & `.env`)
- Create `ticket_api/.env.example` (committed to Git):
  ```env
  DATABASE_URL="postgresql://helpdesk:password123@localhost:5432/helpdesk_db?schema=public"
  PORT=3000
  CORS_ORIGIN="http://localhost:5173"
  ```
- Copy `ticket_api/.env.example` to `ticket_api/.env` locally (ensure `.env` is listed in `.gitignore` and never committed).
- Start the database container:
  ```powershell
  docker compose up -d postgres
  ```

---

## Step 3 — Prisma ORM Schema, Migration & Seed

### 3.1 Install Prisma & Load Env
In `ticket_api/`:
- Install `prisma` (dev) and `@prisma/client` (runtime).
  - *Note on Prisma 7 + ESM:* If installing Prisma 7, also install `@prisma/adapter-pg` and `pg` (plus `@types/pg`) and pass the `PrismaPg` adapter into `PrismaClient`; if using Prisma 6, `DATABASE_URL` in `schema.prisma` works directly with `PrismaClient`. Check `package.json` after install and keep the `.js` import convention for `nodenext`.

### 3.2 `ticket_api/prisma/schema.prisma`
Align field names and enum values directly with `ticket_web/src/Data/`:

```prisma
enum Role {
  CLIENT
  TECHNICIAN
  ADMIN
}

enum TicketStatus {
  OPEN
  IN_PROGRESS
  RESOLVED
  CLOSED
  CANCELLED
}

enum TicketPriority {
  LOW
  MEDIUM
  HIGH
}

model User {
  id           Int      @id @default(autoincrement())
  username     String   @unique
  passwordHash String
  role         Role     @default(CLIENT)
  createdAt    DateTime @default(now())

  authoredTickets Ticket[]  @relation("TicketAuthor")
  assignedTickets Ticket[]  @relation("TicketAssignee")
  comments        Comment[]
}

model Category {
  id          Int      @id @default(autoincrement())
  name        String   @unique
  description String?
  tickets     Ticket[]
}

model Ticket {
  id           Int            @id @default(autoincrement())
  title        String
  description  String?
  status       TicketStatus   @default(OPEN)
  priority     TicketPriority @default(MEDIUM)
  categoryId   Int
  authorId     Int
  assignedToId Int?
  closedAt     DateTime?
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt

  category   Category  @relation(fields: [categoryId], references: [id])
  author     User      @relation("TicketAuthor", fields: [authorId], references: [id])
  assignedTo User?     @relation("TicketAssignee", fields: [assignedToId], references: [id])
  comments   Comment[]
}

model Comment {
  id        Int      @id @default(autoincrement())
  ticketId  Int
  authorId  Int?
  content   String
  isSystem  Boolean  @default(false)
  createdAt DateTime @default(now())

  ticket Ticket @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  author User?  @relation(fields: [authorId], references: [id])
}
```

### 3.3 `PrismaModule` & `PrismaService`
- Create `ticket_api/src/prisma/prisma.service.ts` extending `PrismaClient` with `OnModuleInit` (`await this.$connect()`) and `OnModuleDestroy` (`await this.$disconnect()`).
- Create `ticket_api/src/prisma/prisma.module.ts` decorated with `@Global()` exporting `PrismaService`, and import `PrismaModule` in `AppModule`.

### 3.4 Initial Migration & Seed Script
1. Run initial migration against the running Postgres container:
   ```powershell
   npx prisma migrate dev --name init
   ```
2. Create `ticket_api/prisma/seed.ts` (idempotent `upsert` calls) seeding:
   - **Users:** `client`, `client2` (`CLIENT`), `tech`, `tech2` (`TECHNICIAN`), `admin` (`ADMIN`) with a hashed password placeholder (or `bcrypt` hash ready for M3).
   - **Categories:** `Network`, `Hardware`, `Software`, `Account & Access`.
   - **Tickets:** 4–5 tickets across `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED` linked to seeded users and categories.
   - **Comments:** Mix of user comments (`isSystem: false`) and system activity logs (`isSystem: true`).
3. Configure `"prisma": { "seed": "tsx prisma/seed.ts" }` (or Node's native TS / `prisma.config.ts`) and run:
   ```powershell
   npx prisma db seed
   ```

---

## Step 4 — NestJS Global Pipes, Prefix, CORS & Error Mapping

Install validation packages in `ticket_api/`:
```powershell
npm install class-validator class-transformer
```

Update `ticket_api/src/main.ts`:
- `app.setGlobalPrefix('api')` so all routes live under `/api/...`.
- `app.enableCors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' })`.
- Global validation pipe:
  ```ts
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  ```
- **Consistent HTTP status codes & JSON errors:**
  - `200 OK` on `GET` and `PATCH`
  - `201 Created` on `POST`
  - `204 No Content` on `DELETE` (decorate controller methods with `@HttpCode(HttpStatus.NO_CONTENT)`)
  - `400 Bad Request` on invalid DTO payloads or non-numeric `:id` (`ParseIntPipe`)
  - `404 Not Found` via `NotFoundException` when an ID or foreign key does not exist
  - `409 Conflict` via `ConflictException` (or a small Prisma exception filter handling `P2002` unique violations and `P2003` foreign key blocks) instead of letting Prisma throw an unhandled `500`

---

## Step 5 — Resource Modules (Controller, Service, DTOs)

Create one NestJS module per resource under `ticket_api/src/`. Every DTO uses `class-validator` decorators (`@IsString`, `@IsNotEmpty`, `@IsOptional`, `@IsInt`, `@IsEnum`, `@MinLength`, etc.).

### 5.1 `CategoriesModule` (`src/categories/`)
- `categories.module.ts`, `categories.controller.ts`, `categories.service.ts`, `dto/create-category.dto.ts`, `dto/update-category.dto.ts`.
- Endpoints:
  - `GET /api/categories` — returns categories ordered by `id asc` with `_count: { select: { tickets: true } }`.
  - `GET /api/categories/:id` — returns single category or `404`.
  - `POST /api/categories` — creates category (`201`), returns `409` if `name` already exists.
  - `PATCH /api/categories/:id` — updates `name`/`description` (`200`), `404`/`409`.
  - `DELETE /api/categories/:id` — returns `204`; throw `409 Conflict` (or `400`) if tickets still reference this category.

### 5.2 `UsersModule` (`src/users/`)
- `users.module.ts`, `users.controller.ts`, `users.service.ts`, `dto/create-user.dto.ts`, `dto/update-user.dto.ts`.
- Always use a safe Prisma `select` (`id`, `username`, `role`, `createdAt`) so `passwordHash` is **never** returned in any response.
- Endpoints:
  - `GET /api/users` — list all users.
  - `GET /api/users/:id` — get user or `404`.
  - `POST /api/users` — create user (`201`, checks duplicate `username` -> `409`, stores password hash).
  - `PATCH /api/users/:id` — update `username` or `role` (`200`), `404`/`409`.
  - `DELETE /api/users/:id` — delete user (`204`), `404` if missing.

### 5.3 `TicketsModule` (`src/tickets/`)
- `tickets.module.ts`, `tickets.controller.ts`, `tickets.service.ts`, `dto/create-ticket.dto.ts`, `dto/update-ticket.dto.ts`, `dto/ticket-query.dto.ts`.
- Include `category`, safe `author`, and safe `assignedTo` in ticket responses to match `ticket_web/src/Data/Ticket.ts`.
- Endpoints:
  - `GET /api/tickets` — supports optional query parameters (`status`, `priority`, `categoryId`, `authorId`, `assignedToId`, `search`, `page`, `limit`).
  - `GET /api/tickets/:id` — returns ticket detail or `404`.
  - `POST /api/tickets` — validates `title`, `description?`, `priority?`, `categoryId`, and `authorId` (in M3 `authorId` will come from the JWT user); verifies `categoryId` and `authorId` exist (`400`/`404`), returns `201`.
  - `PATCH /api/tickets/:id` — updates `title`, `description`, `priority`, `categoryId`, `status`, and/or `assignedToId`.
    - Run updates inside `prisma.$transaction`: when `status` transitions to `CLOSED` or `CANCELLED`, set `closedAt = new Date()` (and clear it if reopened); insert an audit `Comment` (`isSystem: true`) describing status/priority/category/assignment changes.
  - `DELETE /api/tickets/:id` — deletes ticket (`204`, cascades its comments).

### 5.4 `CommentsModule` (`src/comments/`)
- `comments.module.ts`, `comments.controller.ts`, `comments.service.ts`, `dto/create-comment.dto.ts`.
- Endpoints (aligned with `ticket_web/src/services/api.ts`):
  - `GET /api/comments?ticketId=:id` — validate `ticketId` query param (`ParseIntPipe`), return comments ordered by `createdAt asc` with safe `author`.
  - `POST /api/comments` — validate `ticketId`, `authorId`, `content`; verify ticket exists (`404`); reject with `400 Bad Request` if ticket `status` is `CLOSED` or `CANCELLED`; force `isSystem: false`; return `201`.
  - `DELETE /api/comments/:id` — verify comment exists (`404`); reject with `400` if `comment.isSystem` is `true`; return `204`.

---

## Step 6 — M2 Verification & Submission Checklist

Run in `ticket_api/`:
```powershell
npm run lint
npm run build
npm run start:dev
```

Verify every item from **Project Guideline.pdf — M2 Backend API**:
- [ ] `ticket_api/docs/api.md` (Appendix B format) and `ticket_api/docs/erd.md` written.
- [ ] NestJS API has one module per resource (`categories`, `users`, `tickets`, `comments`) with controller, service, and DTOs.
- [ ] Prisma schema, migrations (`prisma/migrations/`), and seed script (`prisma/seed.ts`) implemented; PostgreSQL runs in Docker via `docker compose up -d postgres`.
- [ ] CRUD endpoints work for all entities with server-side DTO validation.
- [ ] Correct status codes verified (`200`, `201`, `204`, `400`, `404`) and consistent JSON error shape `{ statusCode, message, error }`.
- [ ] No secrets committed (`ticket_api/.env` gitignored; `ticket_api/.env.example` committed).
- [ ] `MILESTONES.md` M2 question answered: *"Why did you choose this relation (1-N or N-N) between two of your entities?"* (Explain why `Category` 1-N `Ticket`, `User` 1-N `Ticket`, and `Ticket` 1-N `Comment` fit one category/author/parent-ticket per record rather than N-N join tables.)
- [ ] Commit steady progress and tag the milestone:
  ```powershell
  git tag m2
  ```
