# Backend Game Plan — HelpDesk API (`ticket_api/`)

Step-by-step guide to build the NestJS + Prisma + PostgreSQL backend from the current starter `ticket_api/` through **M2 (Core REST API & DB)** and **M3 (JWT Auth, Roles, Ownership & Frontend Cutover)**, aligned with `ticket_web/` and your design rules in `Adr.md`, `Todo.md`, and `backendtodo.md`.

---

## 0. Ground Rules & Key Design Decisions

1. **ESM `.js` Imports (`nodenext`)**: `ticket_api/package.json` uses `"type": "module"`. Every relative import inside `ticket_api/src/` must end with `.js` (for example: `import { PrismaService } from '../prisma/prisma.service.js'`).
2. **Indexed Sequential Integer IDs**: Every model uses `Int @id @default(autoincrement())` plus explicit database indexes (`@@index`) on foreign keys and `[status, updatedAt]`.
3. **No `getUsers()` Leak on Ticket Pages**: `GET /api/tickets`, `GET /api/tickets/:id`, and `GET /api/comments` embed safe `author` and `assignedTo` objects (`{ id, username, role, createdAt }` — never `passwordHash`) and `category`, so client/technician views never need to fetch `/api/users`.
4. **Max 100 Most-Recent Tickets**: `GET /api/tickets` orders by `updatedAt: 'desc'` and caps results at `100` (`take: Math.min(query.limit ?? 100, 100)`).
5. **Active vs Completed Lifecycle**:
   - **Active** (chat open): `OPEN`, `IN_PROGRESS`, `RESOLVED`
   - **Completed** (chat locked, `closedAt` set): `CLOSED`, `CANCELLED`
6. **Active-Only Category Count**: Category `_count.tickets` counts only active tickets (`OPEN`, `IN_PROGRESS`, `RESOLVED`), excluding `CLOSED` and `CANCELLED`.
7. **Transactional System Comments**: `PATCH /api/tickets/:id` updates the ticket and inserts `isSystem: true` audit comments in one `prisma.$transaction(...)`. System comments cannot be deleted (`400 Bad Request`).

---

## Phase 1: PostgreSQL in Docker & Environment Setup

### 1.1 Create Root `docker-compose.yml`

At `Ticketing/docker-compose.yml`:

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

Start PostgreSQL from the root folder:

```powershell
docker compose up -d postgres
```

### 1.2 Create `ticket_api/.env.example` (and local `.env`)

Commit `ticket_api/.env.example` to Git and copy it to `ticket_api/.env` locally (keep `.env` in `.gitignore`):

```env
DATABASE_URL="postgresql://helpdesk:password123@localhost:5432/helpdesk_db?schema=public"
PORT=3000
CORS_ORIGIN="http://localhost:5173"
JWT_SECRET="replace-with-a-long-random-secret"
JWT_EXPIRES_IN="1d"
```

---

## Phase 2: Prisma Schema, Indexes, Migration & Seed

### 2.1 Install M2 Packages in `ticket_api/`

Pin Prisma 6 so `url = env("DATABASE_URL")` works directly without extra driver-adapter boilerplate:

```powershell
cd ticket_api
npm install @prisma/client@^6 class-validator class-transformer dotenv
npm install -D prisma@^6 tsx
npx prisma init
```

### 2.2 Write `ticket_api/prisma/schema.prisma`

Matches `ticket_web/src/Data/` field names and adds indexes on foreign keys and ticket queue sorting:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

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

  @@index([status, updatedAt])
  @@index([categoryId])
  @@index([authorId])
  @@index([assignedToId])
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

  @@index([ticketId, createdAt])
  @@index([authorId])
}
```

Run the first migration:

```powershell
npx prisma migrate dev --name init
```

### 2.3 Create `ticket_api/prisma/seed.ts`

1. Add `"prisma": { "seed": "tsx prisma/seed.ts" }` to `ticket_api/package.json`.
2. In `ticket_api/prisma/seed.ts`, use `upsert` to seed:
   - **Users**: `client`, `client2` (`CLIENT`), `tech`, `tech2` (`TECHNICIAN`), `admin` (`ADMIN`) with password `123` (hashed with `bcrypt` once Phase 6 is added).
   - **Categories**: `Network`, `Hardware`, `Software`, `Account & Access`.
   - **Tickets**: 5 sample tickets across `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `CANCELLED`.
   - **Comments**: Sample user comments (`isSystem: false`) and system events (`isSystem: true`).
3. Run:
   ```powershell
   npx prisma db seed
   ```

---

## Phase 3: Global Bootstrap, Validation, Error Filter & PrismaModule

### 3.1 `PrismaService` & `PrismaModule` (`ticket_api/src/prisma/`)

- `prisma.service.ts`: Extend `PrismaClient`, implement `OnModuleInit` (`await this.$connect()`) and `OnModuleDestroy` (`await this.$disconnect()`).
- `prisma.module.ts`: Decorate with `@Global()`, provide and export `PrismaService`, and import `PrismaModule` into `AppModule`.
- Create a shared constant `src/common/selects/user-select.ts`:
  ```ts
  export const USER_SELECT = {
    id: true,
    username: true,
    role: true,
    createdAt: true,
  } as const;
  ```

### 3.2 `PrismaExceptionFilter` (`src/common/filters/prisma-exception.filter.ts`)

Catch `Prisma.PrismaClientKnownRequestError` so database constraint errors return consistent JSON (`{ statusCode, message, error }`) instead of raw `500` crashes:

- `P2002` (unique constraint, e.g. duplicate username/category name) -> `409 Conflict`
- `P2025` (record not found) -> `404 Not Found`
- `P2003` (foreign key still referenced) -> `400 Bad Request`

### 3.3 Configure `src/main.ts`

1. `import 'dotenv/config';` at line 1.
2. `app.setGlobalPrefix('api');`
3. `app.enableCors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' });`
4. `app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));`
5. `app.useGlobalFilters(new PrismaExceptionFilter());`

---

## Phase 4: M2 Resource Modules (One Module per Entity)

Build 4 folders under `ticket_api/src/`, each with `*.module.ts`, `*.controller.ts`, `*.service.ts`, and `dto/*.dto.ts`. Use `ParseIntPipe` on all `:id` params and `@HttpCode(HttpStatus.NO_CONTENT)` on all `@Delete` routes.

### 4.1 `CategoriesModule` (`src/categories/`)

- **DTOs**:
  - `CreateCategoryDto`: `name` (`@IsString() @IsNotEmpty() @MaxLength(100)`), `description?` (`@IsOptional() @IsString() @MaxLength(500)`).
  - `UpdateCategoryDto`: both fields optional.
- **Active-only count query**:
  ```ts
  const CATEGORY_INCLUDE = {
    _count: {
      select: {
        tickets: {
          where: { status: { notIn: [TicketStatus.CLOSED, TicketStatus.CANCELLED] } },
        },
      },
    },
  } as const;
  ```
- **Endpoints**:
  - `GET /api/categories` -> `200` list ordered by `id: 'asc'` with active `_count.tickets`.
  - `GET /api/categories/:id` -> `200` or `404 NotFoundException`.
  - `POST /api/categories` -> `201` (trims `name`; duplicate triggers `409`).
  - `PATCH /api/categories/:id` -> `200` (`404` if missing, `409` if duplicate).
  - `DELETE /api/categories/:id` -> `204`. Before deleting, check `await prisma.ticket.count({ where: { categoryId: id } })`; if `> 0`, throw `ConflictException('Cannot delete category referenced by tickets')` (`409`).

### 4.2 `UsersModule` (`src/users/`)

- **DTOs**:
  - `CreateUserDto`: `username` (3–50 chars, `@Matches(/^[a-zA-Z0-9_]+$/)`), `password` (6–100 chars), `role?` (`@IsOptional() @IsEnum(Role)`).
  - `UpdateUserDto`: `username?`, `role?`.
- **Service rules**:
  - Every query uses `select: USER_SELECT` so `passwordHash` never leaves the server.
  - Before `remove(id)`, check if the user owns tickets (`prisma.ticket.count({ where: { authorId: id } })`); if `> 0`, throw `ConflictException` (`409`), and unassign any `assignedToId: id` tickets or block cleanly.
- **Endpoints**: `GET /api/users`, `GET /api/users/:id`, `POST /api/users` (`201`), `PATCH /api/users/:id` (`200`), `DELETE /api/users/:id` (`204`).

### 4.3 `TicketsModule` (`src/tickets/`)

- **Embedded relations** (eliminates frontend `getUsers()` calls):
  ```ts
  const TICKET_INCLUDE = {
    category: true,
    author: { select: USER_SELECT },
    assignedTo: { select: USER_SELECT },
  } as const;
  ```
- **DTOs**:
  - `CreateTicketDto`: `title` (`@IsString() @IsNotEmpty() @MaxLength(200)`), `description?` (`@MaxLength(5000)`), `priority?` (`@IsEnum(TicketPriority)`), `categoryId` (`@IsInt() @Min(1)`), `authorId` (`@IsInt() @Min(1)` — replaced by JWT `@CurrentUser()` in Phase 6).
  - `UpdateTicketDto`: optional `title`, `description`, `priority`, `status` (`@IsEnum(TicketStatus)`), `categoryId`, `assignedToId` (`number | null`, use `@ValidateIf((_, v) => v !== null)` so `null` unassigns cleanly).
  - `TicketQueryDto`: optional `status`, `priority`, `categoryId`, `authorId`, `assignedToId`, `search`, `page` (`@Min(1)`), `limit` (`@Min(1) @Max(100)`).
- **Service rules**:
  - **`findAll(query)`**:
    - Filters by `status`, `priority`, `categoryId`, `authorId`, `assignedToId`, and case-insensitive `OR` search on `title` / `description`.
    - Orders by `updatedAt: 'desc'`.
    - Enforces the **max 100 cap**: `const take = Math.min(query.limit ?? 100, 100)` and `skip = ((query.page ?? 1) - 1) * take`.
  - **`create(dto)`**: Verifies `category` and `author` exist (`404` if not), creates ticket (`201`).
  - **`update(id, dto)`**:
    - Loads existing ticket (`404` if missing).
    - Builds `systemMessages: string[]` by comparing old vs new `assignedToId`, `categoryId`, `priority`, and `status`.
    - Sets `closedAt: new Date()` when transitioning into `CLOSED` or `CANCELLED`, and `closedAt: null` if reopened to `OPEN` / `IN_PROGRESS` / `RESOLVED`.
    - Runs `prisma.$transaction`: updates the ticket and `comment.createMany` for any `systemMessages` with `isSystem: true`.
  - **`remove(id)`**: Verifies ticket exists (`404`), deletes ticket (`204`, comments cascade automatically).

### 4.4 `CommentsModule` (`src/comments/`)

- **DTO**: `CreateCommentDto`: `ticketId` (`@IsInt() @Min(1)`), `authorId` (`@IsInt() @Min(1)`), `content` (`@IsString() @IsNotEmpty() @MaxLength(5000)`).
- **Endpoints**:
  - `GET /api/comments?ticketId=<id>`: `ParseIntPipe` on `ticketId`, verifies ticket exists (`404`), returns comments ordered by `createdAt: 'asc'` with `include: { author: { select: USER_SELECT } }`.
  - `POST /api/comments`: Verifies ticket and author exist (`404`); throws `BadRequestException` (`400`) if `ticket.status` is `CLOSED` or `CANCELLED`; creates comment with `isSystem: false` (`201`).
  - `DELETE /api/comments/:id`: Verifies comment exists (`404`); throws `BadRequestException` (`400`) if `comment.isSystem === true`; deletes comment (`204`).

---

## Phase 5: M2 Docs & Verification Checkpoint

1. Create `Docs/M2/api.md` (Appendix B table of all `/api/*` endpoints + consistent error JSON example) and `Docs/M2/erd.md` (Mermaid `erDiagram` + written 1-N relation answer explaining `Category` 1-N `Ticket` and `Ticket` 1-N `Comment`).
2. Verify M2:
   ```powershell
   cd ticket_api
   npm run lint
   npm run build
   npm run start:dev
   ```
3. Test `200`, `201`, `204`, `400`, `404`, and `409` responses, commit, and tag `git tag -a m2 -m "M2 Backend API"`.

---

## Phase 6: M3 Authentication, Roles & Ownership (`ticket_api/`)

### 6.1 Install Auth Packages

```powershell
cd ticket_api
npm install @nestjs/jwt bcrypt
npm install -D @types/bcrypt
```

Update `prisma/seed.ts` and `UsersService.create()` to hash passwords with `await bcrypt.hash(password, 10)` and re-run `npx prisma db seed`.

### 6.2 Build `AuthModule` (`src/auth/`)

- `POST /api/auth/register`: Validates `username` + `password`, hashes password, forces `role: Role.CLIENT`, returns `201` `{ accessToken, user }`.
- `POST /api/auth/login`: Finds user by `username`, verifies `bcrypt.compare(password, user.passwordHash)`, returns `200` `{ accessToken, user }` or `401 UnauthorizedException`.
- `GET /api/auth/me`: Protected by `JwtAuthGuard`, returns the logged-in safe `User`.

### 6.3 Guards & Ownership Rules

- **`JwtAuthGuard`**: Reads `Authorization: Bearer <token>`, verifies JWT, attaches `request.user = { id, username, role }`.
- **`RolesGuard` + `@Roles(...)`**: Returns `403 Forbidden` when `request.user.role` is not in the allowed list.
- **Role & Ownership Matrix**:
  - `/api/users/*`: `@Roles(Role.ADMIN)` on all endpoints; block self-delete (`id === currentUser.id` -> `400`).
  - `/api/categories`: `GET` any logged-in user; `POST` / `PATCH` / `DELETE` `@Roles(Role.ADMIN)`.
  - `/api/tickets`:
    - `GET /api/tickets`: If `CLIENT`, force `query.authorId = currentUser.id` on the server so clients can never query other clients' tickets.
    - `GET /api/tickets/:id`: If `CLIENT` and `ticket.authorId !== currentUser.id`, throw `ForbiddenException` (`403`).
    - `POST /api/tickets`: Take `authorId` from `currentUser.id` (remove `authorId` from `CreateTicketDto`).
    - `PATCH /api/tickets/:id`: `ADMIN` can update any field (including reassigning `assignedToId` and closing); `TECHNICIAN` can claim unassigned tickets and update tickets assigned to them (`403` if assigned to another tech); `CLIENT` can only cancel their own `OPEN` ticket.
    - `DELETE /api/tickets/:id`: `@Roles(Role.ADMIN)`.
  - `/api/comments`:
    - `GET` / `POST`: Take `authorId` from `currentUser.id`; `CLIENT` allowed only on own ticket (`403` otherwise); `TECHNICIAN` allowed only if assigned (`403` otherwise); `ADMIN` allowed on any active ticket.
    - `DELETE /api/comments/:id`: `@Roles(Role.ADMIN)` (and always block `isSystem === true` with `400`).

---

## Phase 7: Frontend Cutover Checklist (`ticket_web/`)

When switching `ticket_web/` from `json-server` to `ticket_api/`:

1. **`ticket_web/src/services/api.ts`**:
   - Change default `BASE_URL` to `import.meta.env.VITE_API_URL || 'http://localhost:3000/api'`.
   - Attach `Authorization: Bearer ${token}` from `localStorage.getItem('helpdesk_token')` in `request()`.
   - Remove `getNextId()` and add `loginApi`, `registerApi`, and `getMeApi`.
2. **`ticket_web/src/stores/auth.ts`**:
   - Store only the JWT token in `localStorage` (`helpdesk_token`), not the raw `User` JSON.
   - Add `initAuth()` calling `GET /api/auth/me` on app startup so roles cannot be tampered with in DevTools.
3. **Stop Calling `getUsers()` in Ticket Views**:
   - In `TicketQueueView.vue`, `ClaimedTicketsView.vue`, and `TicketDetailView.vue`, read `t.assignedTo?.username`, `t.author?.username`, and `c.author?.username` directly from the API response and remove `getUsers()` from `Promise.all(...)` (since `/api/users` is `ADMIN`-only).
4. **Avoid Duplicate System Comments in `TicketDetailView.vue`**:
   - Remove the client-side `logSystemMessages()` helper and instead re-fetch `comments.value = await getCommentsByTicket(ticket.value.id)` after `updateTicket(...)`, since `TicketsService.update()` creates the `isSystem: true` comment inside its database transaction.
5. **Finish `NewTicketView.vue` & Table Option in `MyTicketsView.vue`**:
   - Complete the `title`, `priority`, `description`, and `handleSubmit` form wiring in `NewTicketView.vue`.
   - If following `Adr.md` item 1.2, render `MyTicketsView.vue` tickets as table rows matching `TicketQueueView.vue`.
6. **Clean Up Mock Files**:
   - Delete `ticket_web/db.json` and remove `"mock-api"` / `json-server` from `ticket_web/package.json`.
