# Phase 3 — M3 to M5 Roadmap (Complete Frontend & Backend)

Roadmap from the end of **M2** ([Phase2.md](./Phase2.md)) to a complete, tested, deployed full-stack **HelpDesk** application (**M3**, **M4**, and **M5**), aligned with [Project Guideline.pdf](../../ticket_web/Docs/Project%20Guideline.pdf).

---

## Starting Point After M2 (`ticket_web/` Gap Inventory)

Since commit `fbb35c3` (the M1 `json-server` prototype) and the restructure into `ticket_web/` + `ticket_api/`:

**Already in place in `ticket_web/`:**
- Standardized camelCase types in `src/Data/` (`User.ts`, `Categories.ts`, `Ticket.ts`, `Comment.ts`).
- 10 routes with `meta.public` / `meta.roles` and navigation guards in `src/router/index.ts`.
- Shared UI components (`AppLayout.vue`, `ConfirmModal.vue`, `PopUp.vue`, `PriorityBadge.vue`, `RoleBadge.vue`, `StatusBadge.vue`) and `useToast.ts`.
- `LandingView.vue`, `LoginView.vue`, and `RegisterView.vue` (currently wired to mock `getUsers()` / `createUser()`).

**Remaining gaps to close in M3–M4:**
1. **`src/services/api.ts`:** Still uses `getNextId()`, has no `Authorization: Bearer <token>` header, has no `auth` endpoints, is missing `updateUser` / `deleteUser`, and calls `response.json()` unconditionally (which fails on `204 No Content` responses from `DELETE`).
2. **`src/stores/auth.ts`:** Still authenticates by scanning `getUsers()` without password verification or JWT persistence.
3. **7 stub / partial views** (reference layouts and flows exist in commit `fbb35c3`, using the old PascalCase field names):
   - `MyTicketsView.vue` (20 lines, calls unawaited `getCategories()`)
   - `NewTicketView.vue` (34 lines, category dropdown only)
   - `TicketQueueView.vue` (21 lines, displays ticket count only)
   - `ClaimedTicketsView.vue` (3-line stub)
   - `TicketDetailView.vue` (3-line stub)
   - `CategoriesView.vue` (3-line stub)
   - `UsersView.vue` (3-line stub)

---

## Milestone 3 — Integrated App (Week 9)

**Goal:** Remove the mock API completely, add real JWT authentication + role/ownership authorization on NestJS, and connect `ticket_web/` to `ticket_api/`.

### 3.1 Backend: Auth, Hashing, JWT & Guards (`ticket_api/`)

1. **Install dependencies:**
   - `@nestjs/jwt`, `bcrypt` (and `@types/bcrypt` as dev dependency).
   - Add `JWT_SECRET` and `JWT_EXPIRES_IN=1d` to `ticket_api/.env.example` and `ticket_api/.env`.
2. **Update seed (`prisma/seed.ts`):**
   - Hash seeded passwords (`123` or stronger dev passwords documented in `README.md`) with `bcrypt` so seeded accounts (`client`, `client2`, `tech`, `tech2`, `admin`) can log in immediately.
3. **Create `AuthModule` (`src/auth/`):**
   - `POST /api/auth/register` — validates `username` (min 3 chars) and `password` (min 6 chars), hashes password with `bcrypt`, forces `role: 'CLIENT'` (never trust client-supplied role), returns `201` `{ accessToken, user }`, or `409 Conflict` if username exists.
   - `POST /api/auth/login` — verifies `username` + `password` against `passwordHash`, returns `200` `{ accessToken, user }`, or `401 Unauthorized` on mismatch.
   - `GET /api/auth/me` — protected by `JwtAuthGuard`, returns current `User` without `passwordHash`.
4. **Create Guards & Decorators (`src/auth/`):**
   - `JwtAuthGuard`: validates `Authorization: Bearer <token>` and attaches `{ id, username, role }` to `request.user`.
   - `RolesGuard` + `@Roles(...)` decorator: checks `request.user.role` against allowed roles (`403 Forbidden` if insufficient).
   - `@CurrentUser()` parameter decorator to extract `request.user` cleanly in controllers.
5. **Enforce Roles & Ownership Across M2 Modules:**
   - **`UsersModule`:** `ADMIN` only for all `/api/users` routes; block deleting own user (`id === currentUser.id` -> `400`).
   - **`CategoriesModule`:** `GET` for any logged-in user; `POST`, `PATCH`, `DELETE` for `ADMIN` only.
   - **`TicketsModule`:**
     - `GET /api/tickets`: `CLIENT` sees only `authorId === currentUser.id`; `TECHNICIAN` and `ADMIN` see all tickets.
     - `GET /api/tickets/:id`: `CLIENT` gets `403` if `ticket.authorId !== currentUser.id`.
     - `POST /api/tickets`: set `authorId` from `@CurrentUser().id` (ignore any body `authorId`); any logged-in `CLIENT` (or staff if permitted) can create.
     - `PATCH /api/tickets/:id`:
       - `CLIENT` cannot change status/assignee/priority/category (or restrict to `ADMIN` and assigned `TECHNICIAN`; allow unassigned `TECHNICIAN` to claim).
       - Unassigned `TECHNICIAN` cannot modify another technician's assigned ticket (`403`).
       - `ADMIN` can reassign, edit priority/category/status, and close/cancel any ticket.
     - `DELETE /api/tickets/:id`: `ADMIN` only (or ticket owner if `OPEN`).
   - **`CommentsModule`:**
     - `GET /api/comments?ticketId=...`: verify caller can access that ticket (`CLIENT` must own it -> `403` otherwise).
     - `POST /api/comments`: derive `authorId` from `@CurrentUser().id`; `CLIENT` only on own tickets; `TECHNICIAN` only if assigned (or staff rules matching UI); `ADMIN` on any active ticket; reject `400` if ticket is `CLOSED` or `CANCELLED`.
     - `DELETE /api/comments/:id`: allow only `ADMIN` or comment author (`comment.authorId === currentUser.id` -> `403` otherwise); never delete `isSystem: true` events (`400`/`403`).

### 3.2 Frontend: Real API & Auth Wiring (`ticket_web/`)

1. **Update `ticket_web/src/services/api.ts`:**
   - Set `VITE_API_URL` default to `http://localhost:3000/api` (add `ticket_web/.env.example`).
   - Remove `getNextId()`.
   - Read token from `localStorage.getItem('accessToken')` and attach `Authorization: Bearer <token>` on every request.
   - Handle `response.status === 204` by returning `undefined as T` before calling `response.json()`.
   - Parse NestJS JSON error bodies (`{ statusCode, message, error }`) into readable error messages.
   - Add `authApi` (`login`, `register`, `me`), `updateUser`, `deleteUser`, and ticket query/update helpers.
2. **Update `ticket_web/src/stores/auth.ts`:**
   - Hold `currentUser` and `accessToken` (persisted in `localStorage`).
   - Implement `login(username, password)` -> `POST /api/auth/login`.
   - Implement `register(username, password)` -> `POST /api/auth/register`.
   - Implement `initAuth()` -> calls `GET /api/auth/me` on app startup (`main.ts` / router guard) when a token exists, clearing invalid/expired tokens.
   - Implement `logout()` -> clears `currentUser`, `accessToken`, and `localStorage`.
3. **Update `LoginView.vue`, `RegisterView.vue`, and `AppLayout.vue`:**
   - Pass `password` to `auth.login(username, password)` and `auth.register(username, password)`.
   - Replace `alert(...)` in `RegisterView.vue` with inline error handling and `useToast`.
   - Ensure UI hides links/buttons a role cannot perform (`AppLayout.vue` nav links, admin/tech controls).
4. **Remove Mock Infrastructure:**
   - Remove `json-server` and the `"mock-api"` script from `ticket_web/package.json`.
   - Remove `ticket_web/db.json`.

### 3.3 M3 Checklist & Tag
- [ ] Frontend calls real NestJS API; `json-server` and `db.json` removed.
- [ ] Register, login, logout work with hashed passwords and JWT.
- [ ] NestJS `JwtAuthGuard`, `RolesGuard`, and ownership checks enforced on all routes.
- [ ] Vue route guards and UI visibility match user roles; page reload preserves session via `/api/auth/me`.
- [ ] Week 9 security checklist verified (no committed secrets, CORS restricted, DTO validation active, no raw SQL / unescaped `v-html`).
- [ ] Answer M3 question in `MILESTONES.md`: *"Where is the token stored in the browser, and what attack does that choice protect against or expose?"* (`localStorage` avoids CSRF automatically because it is not sent with cross-site cookies, but is exposed if an XSS vulnerability exists — mitigated by Vue escaping and avoiding `v-html`).
- [ ] Tag milestone: `git tag m3`.

---

## Milestone 4 — Feature Complete, Stretch Feature, Tests & Swagger (Week 12)

**Goal:** Rebuild all remaining Vue views on the normalized types and real API, implement the stretch feature (**Search, Filter & Pagination**), expose Swagger docs, and pass unit + e2e tests.

### 4.1 Complete All 7 Remaining Views (`ticket_web/src/views/`)
Use commit `fbb35c3` as the UX reference, rewritten cleanly with the camelCase types (`id`, `title`, `status`, `priority`, `categoryId`, `authorId`, `assignedToId`, `content`, `isSystem`, `createdAt`, `updatedAt`) and loading/empty/error states in every view:

1. **`MyTicketsView.vue` (`/tickets`):**
   - Fetch tickets (`GET /api/tickets`) and categories (`GET /api/categories`) inside `onMounted` with loading, empty (`+ New Ticket` CTA), and error/retry states.
   - Filter tabs: **All**, **Active** (`OPEN`, `IN_PROGRESS`), **Completed** (`RESOLVED`, `CLOSED`, `CANCELLED`).
   - Clicking a card navigates to `/tickets/:id`.
2. **`NewTicketView.vue` (`/tickets/new`):**
   - Form fields: `title`, `description`, `categoryId`, `priority`.
   - Client-side validation (non-empty title, selected category) + server `400` error display.
   - Calls `createTicket(...)`, shows toast, navigates to `/tickets/:id`.
3. **`TicketQueueView.vue` (`/queue`) — Stretch Feature (Search, Filter & Pagination):**
   - Upgrade `GET /api/tickets` in `ticket_api` to return `{ data: Ticket[], meta: { total, page, limit, totalPages } }` when pagination/filter params are supplied (`search`, `status`, `priority`, `categoryId`, `assignedToId`, `page=1`, `limit=10`).
   - Replicate the Active/Completed toggle, keyword search (debounced), Status/Priority/Category dropdowns, "Reset filters" button, table columns, and server-driven 10-per-page pagination controls.
4. **`ClaimedTicketsView.vue` (`/claimed_ticket`):**
   - Query `GET /api/tickets?assignedToId=<currentUser.id>` with **All Assigned**, **Active**, and **Resolved / Closed** tabs plus loading/empty/error states.
5. **`TicketDetailView.vue` (`/tickets/:id`):**
   - Handle `403` (Access Denied card) and `404` (Not Found card with retry) from the real API.
   - Display header, `PriorityBadge`, `StatusBadge`, category, author, timestamps, and description.
   - Discussion timeline:
     - User comments (`!cmt.isSystem`): initials avatar, `author.username`, `RoleBadge`, timestamp, delete button (visible to `ADMIN` or comment author) with `ConfirmModal`.
     - System events (`cmt.isSystem`): centered clock icon, `cmt.content`, timestamp (no delete button).
     - Comment composer with loading state, replaced by locked banner when `status` is `CLOSED`/`CANCELLED` or when an unassigned `TECHNICIAN` views the ticket.
   - Staff sidebar:
     - **Claim Ticket** button (`TECHNICIAN` when `assignedToId` is null).
     - **Assign To** dropdown (`ADMIN` only).
     - **Status**, **Priority**, **Category** dropdowns calling `PATCH /api/tickets/:id` (backend transaction creates the `isSystem: true` comment; re-fetch comments so timeline stays authoritative).
     - **Close Ticket** button with `ConfirmModal`.
6. **`CategoriesView.vue` (`/categories`):**
   - Table showing category name, description, and ticket count (`_count.tickets`).
   - Add/Edit modal with client validation and `409` duplicate error handling.
   - Delete confirmation modal (disable or display clear error when `_count.tickets > 0`).
7. **`UsersView.vue` (`/user`):**
   - Table showing users with `RoleBadge` and `createdAt`.
   - Add/Edit modal (create requires username + password + role; edit updates username + role).
   - Delete confirmation modal preventing self-deletion.

### 4.2 Swagger Documentation (`ticket_api/`)
- Install `@nestjs/swagger` (`swagger-ui-express` if required by Express adapter).
- Configure `SwaggerModule.setup('api/docs', app, document)` in `src/main.ts` with `DocumentBuilder().addBearerAuth()`.
- Add `@ApiTags(...)`, `@ApiBearerAuth()`, and `@ApiProperty()` / `@ApiPropertyOptional()` decorators on controllers and DTOs so Swagger UI at `/api/docs` documents all schemas and endpoints accurately.

### 4.3 Automated Tests
`ticket_api` is configured with **Vitest 4** and **Supertest 7**:
- **Backend unit tests (`ticket_api/src/**/*.spec.ts`):**
  - `auth.service.spec.ts`: password hashing, duplicate registration `409`, invalid login `401`.
  - `tickets.service.spec.ts`: client scoping, transaction creating system comment on status update, closing sets `closedAt`.
  - `categories.service.spec.ts` & `comments.service.spec.ts`: blocking category delete when tickets exist, blocking comments on `CLOSED` tickets, blocking deletion of `isSystem` comments.
- **Backend e2e tests (`ticket_api/test/*.e2e-spec.ts` via `npm run test:e2e`):**
  - Register & login flow returning JWT.
  - Validation `400` on malformed DTOs.
  - Role guard `403` (client calling `POST /api/categories` or reading another client's ticket) and `404` on missing resources.
  - Full ticket -> comment -> status update -> delete lifecycle against a test DB.
- **Frontend unit tests (`ticket_web/src/__tests__/*.spec.ts` via `npm run test:unit`):**
  - `auth` store login/logout/`homeRoute` tests and component validation tests.

### 4.4 M4 Checklist & Tag
- [ ] All MVP user stories work end-to-end across `CLIENT`, `TECHNICIAN`, and `ADMIN`.
- [ ] Stretch feature (search, filter & pagination) works server-side and in UI.
- [ ] Unit tests and e2e tests pass (`npm test`, `npm run test:e2e`, `npm run test:unit`).
- [ ] Swagger UI live at `/api/docs`.
- [ ] Answer M4 question in `MILESTONES.md`: *"Pick one test. What bug would it catch?"*
- [ ] Tag milestone: `git tag m4`.

---

## Milestone 5 — Deployment, CI & Final Submission (Weeks 14–16)

**Goal:** One-command `docker compose up` stack, green GitHub Actions CI, complete documentation, and code freeze for the Week 16 presentation and defence.

### 5.1 Dockerfiles & Full-Stack `docker-compose.yml`
1. **`ticket_api/Dockerfile`:**
   - Multi-stage build (`node:22-alpine` or `node:24-alpine`).
   - Build stage: install dependencies, copy `prisma/` & `src/`, run `npx prisma generate` and `npm run build`.
   - Runtime stage: install production deps + Prisma CLI (for `migrate deploy`), copy `dist/` and `prisma/`, run `npx prisma migrate deploy && node dist/main.js` on startup.
2. **`ticket_web/Dockerfile` + `nginx.conf`:**
   - Build stage: run `npm ci` and `npm run build-only` (with `VITE_API_URL=/api`).
   - Runtime stage (`nginx:alpine`): serve `dist/` with SPA fallback (`try_files $uri $uri/ /index.html;`) and proxy `/api/` to `http://api:3000/api/`.
3. **Update root `docker-compose.yml`:**
   - Add `api` (depends on `postgres` `service_healthy`) and `web` (depends on `api`) services so the entire stack runs via `docker compose up --build`.

### 5.2 GitHub Actions CI (`.github/workflows/ci.yml`)
Run on every `push` and `pull_request`:
- **API job:** `npm ci` -> `npx prisma generate` -> `npm run lint` -> `npm test` -> `npm run build` (plus e2e service container job if desired).
- **Web job:** `npm ci` -> `npm run type-check` -> `npm run test:unit -- --run` -> `npm run build-only`.

### 5.3 Root Submission Docs & Final Verification
- **`PROPOSAL.md`** (root, Appendix A template): 2-sentence problem statement, roles (`CLIENT`, `TECHNICIAN`, `ADMIN`), 6–10 user stories with acceptance criteria for top 3, MVP scope, entity table, stretch feature (`Search, filter and pagination`).
- **`MILESTONES.md`** (root): complete M0–M5 checklists and written "explain your design" answers (including M5: *"What happens, step by step, between `git push` and your change being live?"*).
- **`README.md`** (root, Appendix B template): screenshots, `web (Vue) -> api (NestJS) -> PostgreSQL` architecture diagram, `docker compose up` instructions, environment variables table, seeded test accounts table, Swagger `/api/docs` link, and unit/e2e test commands.
- **Final security & git hygiene check:** confirm `.env` files are never tracked in Git history and `git status` is clean.
- **Tags:** `git tag m5` (Week 14) and `git tag final` (Week 15 code freeze for Week 16 demo & defence).
