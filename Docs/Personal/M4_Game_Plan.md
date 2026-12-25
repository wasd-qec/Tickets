# M4 Game Plan — Feature Complete (`ticket_api/` & `ticket_web/`)

Step-by-step guide to finish **M4 (Feature Complete — Week 12)** per `Docs/Personal/Project Guideline.pdf` and your MVP stories in `Docs/Legacy/PROPOSAL_V2.md`.

---

## 0. M4 Requirements Checklist (Project Guideline)

| #           | Requirement                                                           | Target in This Repo                                                                                                           |
| ----------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **1** | Every MVP user story works end to end                                 | Stories 1–4 and 6–10 in `PROPOSAL_V2.md` work cleanly across `ticket_web/` + `ticket_api/` + PostgreSQL               |
| **2** | Stretch feature implemented                                           | Server-side **search, filter, and pagination (10 per page)** on `GET /api/tickets` wired into `TicketQueueView.vue` |
| **3** | Unit tests for core services; e2e tests for main endpoints; all green | Vitest unit tests (`ticket_api/src/**/*.spec.ts`) + Supertest e2e tests (`ticket_api/test/*.e2e-spec.ts`)                 |
| **4** | Swagger documentation available                                       | `@nestjs/swagger` served at `http://localhost:3000/api/docs` with Bearer JWT auth                                         |
| **5** | Written M4 "Explain" answer                                           | `Docs/M4/M4.md` (and `MILESTONES.md`): *"Pick one test. What bug would it catch?"*                                      |

> **Ground rules reminder:**
>
> - Keep ESM `.js` extensions on all relative imports inside `ticket_api/src/` and `ticket_api/test/` (`nodenext`).
> - If PowerShell blocks `npm`/`npx`, use `npm.cmd`/`npx.cmd`.

---

## Phase 1: Close Remaining MVP User Story Gaps

These are the exact gaps currently in `ticket_api/` and `ticket_web/` against Stories 1–4 and 6–10:

### 1.1 Fix `ClaimedTicketsView.vue` Tab & Filter Bug (Story 7)

- In `ticket_web/src/views/ClaimedTicketsView.vue`, line 72 currently renders `v-for="t in tickets"` instead of `v-for="t in Mytickets"`, ignoring both the `assignedToId` filter and the `ALL` / `OPEN` / `COMPLETED` tabs.
- Update the loop to `v-for="t in Mytickets"`, add an empty-state box when `Mytickets.length === 0`, and remove the unused `getTicketById` import.
- Read `t.category?.name ?? getCategoryName(categories, t.categoryId)` so embedded category data is used directly.

### 1.2 Fix Technician Comment Visibility on Unassigned Tickets (Stories 4 & 8)

- In `ticket_api/src/comments/comments.service.ts`, `assertTicketAccess()` currently throws `403 Forbidden` whenever `user.role === Role.TECHNICIAN && ticket.assignedToId !== user.id` on **both** `findByTicket` (`GET`) and `create` (`POST`).
- Because `TicketDetailView.vue` calls `getTicketById()` and `getCommentsByTicket()` together in `Promise.all(...)`, opening an unassigned ticket as a Technician currently fails with `403`.
- **Fix:**
  - `GET /api/comments?ticketId=:id`: allow `CLIENT` only if `ticket.authorId === user.id`; allow `TECHNICIAN` and `ADMIN` on any ticket (matches `PROPOSAL_V2.md` Story 4: *"regular comments and system activity events are visible to the Ticket Owner (Client), Technicians, and Admins"*).
  - `POST /api/comments`: keep `CLIENT` own-ticket check; for `TECHNICIAN`, decide and stay consistent with Story 8 (either allow only when `assignedToId === user.id`, or allow on any active ticket) and mirror the same rule in `TicketDetailView.vue`'s `canPostComment()`.

### 1.3 Finish `TicketDetailView.vue` Role Actions & Badges (Stories 3, 4, 7, 8)

Update `ticket_web/src/views/TicketDetailView.vue`:

1. **Client Cancel button (Story 3):** When `auth.currentUser?.role === 'CLIENT'` and `ticket.status === 'OPEN'`, show a **Cancel Ticket** button with `ConfirmModal` calling `updateTicket(ticket.id, { status: 'CANCELLED' })`.
2. **Comment Role Badges (Story 8):** Render `<RoleBadge v-if="c.author?.role" :role="c.author.role" />` beside each non-system comment author.
3. **Technician View-Only Guard (Story 7):** If `auth.currentUser?.role === 'TECHNICIAN'` and `ticket.assignedToId` is set to a **different** technician, display a view-only banner and hide/disable the Staff Actions controls and comment box.
4. **Admin Reassign Dropdown (Admin oversight):** When `isAdmin` is true, load `getUsers()` (filtered to `TECHNICIAN`/`ADMIN`) and render an Assignee `<select>` calling `handleTicketUpdate({ assignedToId: newId || null })`.
5. **Comment Lock Sync:** In `canPostComment(ticket)`, disallow commenting if `CLOSED`/`CANCELLED`, or if a Technician is not allowed to post on unassigned/other-tech tickets.

### 1.4 Use Server `_count.tickets` in `CategoriesView.vue` (Story 9)

- In `ticket_web/src/views/CategoriesView.vue`, `loadData()` currently fetches both `getCategories()` and `getTickets()` just to compute usage counts client-side.
- Use `cat._count?.tickets ?? 0` returned by `GET /api/categories` and remove the redundant `getTickets()` call.
- Check `ticket_api/src/categories/categories.service.ts` `remove(id)`: ensure deleting a category referenced by tickets throws `409 Conflict` (or `400 Bad Request` — keep consistent with `Docs/M2/api.md` and your e2e tests).

### 1.5 Verify Registration Validation Alignment (Story 1)

- In `ticket_web/src/views/RegisterView.vue`, match `RegisterDto`'s alphanumeric/underscore rule (`/^[a-zA-Z0-9_]+$/`) client-side so invalid usernames are caught before hitting the API.

---

## Phase 2: Stretch Feature — Server-Side Search, Filter & Pagination (10/page)

Your chosen stretch feature in `PROPOSAL_V2.md` is **Search + filter + pagination (10 items per page)** backed by the API.

### 2.1 Return Total Count & Pagination Metadata from `GET /api/tickets`

Currently `TicketsService.findAll(query)` in `ticket_api/src/tickets/tickets.service.ts` returns `Ticket[]` with `take = Math.min(query.limit ?? 100, 100)` and no total count, while `TicketQueueView.vue` fetches all tickets and slices client-side.

1. Update `TicketQueryDto` (`ticket_api/src/tickets/dto/ticket-query.dto.ts`):
   - Keep `status`, `priority`, `categoryId`, `authorId`, `assignedToId`, `search`, `page` (`@Min(1)`), `limit` (`@Min(1) @Max(100)`).
   - Add an optional `group?: 'ACTIVE' | 'COMPLETED'` filter (`ACTIVE` = `['OPEN', 'IN_PROGRESS', 'RESOLVED']`, `COMPLETED` = `['CLOSED', 'CANCELLED']`) so the Active/Completed queue toggle paginates accurately on the server.
2. Update `TicketsService.findAll(query)`:
   - Run `prisma.$transaction([prisma.ticket.findMany(...), prisma.ticket.count({ where })])`.
   - Default `limit` to `10` (or keep `100` when omitted and pass `limit=10` from `TicketQueueView.vue`), capped at `100`.
   - Return a consistent paginated shape (recommended):
     ```ts
     {
       data: tickets,
       total,
       page,
       limit,
       totalPages: Math.max(1, Math.ceil(total / limit)),
     }
     ```
   - *(If you prefer keeping `GET /api/tickets` returning `Ticket[]`, expose `X-Total-Count` header with `exposedHeaders: ['X-Total-Count']` in CORS — pick one shape and document it in Swagger and `Docs/M2/api.md`.)*

### 2.2 Wire Query Params into `ticket_web/`

1. In `ticket_web/src/services/api.ts`, update `getTickets(params?: TicketQueryParams)` to build a `URLSearchParams` query string (`/tickets?search=...&status=...&priority=...&categoryId=...&group=...&page=...&limit=10`).
2. Update callers (`TicketQueueView.vue`, `MyTicketsView.vue`, `ClaimedTicketsView.vue`) for the response shape:
   - **`TicketQueueView.vue`**: Watch `activeToggle`, `statusFilter`, `priorityFilter`, `categoryFilter`, `currentPage`, and debounced `search` (~300ms) -> call `getTickets({ ..., page: currentPage.value, limit: 10 })` and render `totalPages` from the API response.
   - **`MyTicketsView.vue`**: Pass `limit: 100` (or paginate) — server already scopes `CLIENT` to their own tickets.
   - **`ClaimedTicketsView.vue`**: Pass `assignedToId: auth.currentUser.id` (and optional `group`/`limit`) to `getTickets(...)`.

---

## Phase 3: Swagger / OpenAPI Documentation (`/api/docs`)

Required by Project Guideline M4 (`Swagger documentation available`) and Appendix B (`Swagger at /api/docs`).

### 3.1 Install Package

```powershell
cd ticket_api
npm install @nestjs/swagger
```

### 3.2 Configure Swagger in `ticket_api/src/main.ts`

After `app.setGlobalPrefix('api')` and before `app.listen(...)`:

```ts
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const swaggerConfig = new DocumentBuilder()
  .setTitle('HelpDesk Ticketing API')
  .setDescription('REST API for HelpDesk IT Support & Ticketing System')
  .setVersion('1.0')
  .addBearerAuth()
  .build();

const document = SwaggerModule.createDocument(app, swaggerConfig);
SwaggerModule.setup('api/docs', app, document);
```

### 3.3 Decorate Controllers & DTOs

- Add `@ApiTags('auth' | 'categories' | 'users' | 'tickets' | 'comments')` to each controller.
- Add `@ApiBearerAuth()` to every controller/route guarded by `JwtAuthGuard` (all except `POST /api/auth/register` and `POST /api/auth/login`).
- Add `@ApiProperty()` / `@ApiPropertyOptional()` (with `enum`, `example`, `nullable`) to all DTOs under `src/*/dto/*.dto.ts` so Swagger UI renders full request schemas and query parameters cleanly.
- Verify live by opening `http://localhost:3000/api/docs`, clicking **Authorize** with a JWT from `POST /api/auth/login`, and executing endpoints from Swagger UI.

---

## Phase 4: Unit Tests & E2E Tests (Vitest + Supertest)

`ticket_api/` is already configured with **Vitest** (`vitest.config.ts`, `vitest.config.e2e.ts`) and **Supertest**.

### 4.1 Unit Tests for Core Services (`ticket_api/src/**/*.spec.ts`)

Create focused unit tests mocking `PrismaService` (and `JwtService` for auth) with `vi.fn()` — no database required:

1. **`src/auth/auth.service.spec.ts`**:
   - `register()` hashes password (never stores plaintext), forces `Role.CLIENT`, returns `{ accessToken, user }`.
   - `login()` returns `{ accessToken, user }` on valid credentials; throws `UnauthorizedException` (`401`) on unknown user or wrong password.
   - `me()` returns safe user or throws `NotFoundException` (`404`).
2. **`src/tickets/tickets.service.spec.ts`**:
   - `findAll()` forces `authorId = user.id` for `CLIENT` even if a different `authorId` is passed; caps `limit` at `100`; builds case-insensitive `search` filter.
   - `findOne()` throws `ForbiddenException` (`403`) when `CLIENT` accesses another client's ticket; throws `NotFoundException` (`404`) when missing.
   - `update()` allows `CLIENT` to cancel their own `OPEN` ticket -> `CANCELLED`, throws `ForbiddenException` when cancelling `IN_PROGRESS` or modifying title/priority; blocks `TECHNICIAN` from editing another tech's assigned ticket (`403`); runs `$transaction` and writes `isSystem: true` comments + sets `closedAt` on `CLOSED`/`CANCELLED`.
3. **`src/comments/comments.service.spec.ts`**:
   - `create()` rejects comments on `CLOSED`/`CANCELLED` tickets (`BadRequestException` `400`); rejects `CLIENT` commenting on another client's ticket (`ForbiddenException` `403`).
   - `remove()` rejects deleting `isSystem: true` comments (`BadRequestException` `400`).
4. **`src/categories/categories.service.spec.ts`**:
   - `remove()` rejects deleting a category that still has tickets (`ConflictException` `409`); deletes unused category cleanly.
5. **`src/users/users.service.spec.ts`**:
   - `remove()` rejects self-deletion (`id === currentUserId` -> `BadRequestException` `400`).

Run unit tests:

```powershell
cd ticket_api
npm test
```

### 4.2 E2E Tests for Main Endpoints (`ticket_api/test/*.e2e-spec.ts`)

1. Create a shared test bootstrap helper (`ticket_api/test/test-app.ts`) that mirrors `src/main.ts` **exactly**:
   - `app.setGlobalPrefix('api')`
   - `app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))`
   - `app.useGlobalFilters(new PrismaExceptionFilter())`
2. Fix `ticket_api/test/app.e2e-spec.ts` (update path to `/api` or keep smoke test aligned with `setGlobalPrefix('api')`).
3. Create **`ticket_api/test/tickets-auth.e2e-spec.ts`** (or split by domain: `auth.e2e-spec.ts`, `tickets.e2e-spec.ts`) against your running PostgreSQL DB, cleaning up any test-created rows in `afterAll` (use uniquely prefixed usernames/titles so seeded data stays intact):
   - **Auth flow:**
     - `POST /api/auth/register` -> `201`, duplicate username -> `409`, short password -> `400`.
     - `POST /api/auth/login` -> `200` with `accessToken`, wrong password -> `401`.
     - `GET /api/auth/me` -> `200` with Bearer token, `401` without token.
   - **Role & ownership authorization:**
     - `GET /api/users` -> `403` as `CLIENT`/`TECHNICIAN`, `200` as `ADMIN`.
     - `POST /api/categories` -> `403` as `CLIENT`, `201` as `ADMIN`; `DELETE` unused category -> `204`.
     - `GET /api/tickets/:id` -> `403` when Client B requests Client A's ticket.
     - `PATCH /api/tickets/:id` -> `403` when Client B tries to update/cancel Client A's ticket; `200` when Client A cancels own `OPEN` ticket; `403` when Client A tries to cancel an `IN_PROGRESS` ticket or change priority.
   - **Stretch feature (Search, Filter, Pagination):**
     - `GET /api/tickets?search=<keyword>&priority=HIGH&page=1&limit=10` -> `200`, returns only matching items and respects `limit=10`.
   - **Comments & audit trail:**
     - `POST /api/comments` on active ticket -> `201`.
     - `POST /api/comments` on `CLOSED`/`CANCELLED` ticket -> `400`.
     - `DELETE /api/comments/:id` on a `isSystem: true` comment -> `400` even as `ADMIN`.

Run e2e tests (with PostgreSQL running via `docker compose up -d postgres`):

```powershell
cd ticket_api
npm run test:e2e
```

---

## Phase 5: M4 Docs & Verification Checkpoint

1. Create `Docs/M4/M4.md` (and keep root `MILESTONES.md` updated if needed) with:
   - M4 checklist status.
   - Written answer to **"Pick one test. What bug would it catch?"** — cite the exact test file and test name you wrote in Phase 4 (for example, the ownership test in `tickets.service.spec.ts` or `tickets.e2e-spec.ts` proving Client B receives `403` on Client A's ticket, or the comment-lock test proving `POST /api/comments` returns `400` on `CLOSED`/`CANCELLED` tickets).
2. Run full verification (all green):
   ```powershell
   # Backend (with Postgres up)
   cd ticket_api
   npm run lint
   npm test
   npm run test:e2e
   npm run build

   # Frontend
   cd ..\ticket_web
   npm run build
   ```
3. Manually walk through all 9 MVP user stories (Stories 1–4, 6–10) + `/api/docs` Swagger UI in the browser.
4. Commit and tag M4:
   ```powershell
   git tag -a m4 -m "M4 Feature complete"
   git push origin main
   git push origin m4
   ```
