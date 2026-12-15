# Week 5 — Project Report (M1)

## What Was Asked (W05 Practice Handout — Part F / M1)

1. Mock API (`db.json`) with our project's entities and README run instructions (`npm run mock-api`, `npm run dev`).
2. M1 review documentation covering:
   - How every page handles the 4 states (loading, error, empty, success).
   - Why each piece of state lives in a Pinia store vs inside a component.
   - Where form/input fields are validated.

---

## What We Answered / Project Report (HelpDesk Ticketing)

### 1. Run Commands (`ticket_web/package.json`)

- `npm run mock-api` → `json-server --watch db.json --port 3000`
- `npm run dev` → `vite` (default `http://localhost:5173`)

### 2. Entities in `ticket_web/db.json`

- **`users`**: `id`, `username`, `password`, `role` (`CLIENT` | `TECHNICIAN` | `ADMIN`)
- **`categories`**: `id`, `name`, `description`
- **`tickets`**: `id`, `title`, `description`, `status`, `priority`, `categoryId`, `authorId`, `assigneeId`, `createdAt`, `updatedAt`
- **`comments`**: `id`, `ticketId`, `authorId`, `content`, `createdAt`, `isSystem?`

### 3. The 4 Page States (M1 Requirement)

- **Loading**: `isLoading` ref initialized to `true` during `onMounted` `Promise.all(...)` fetches; renders a loading spinner/message while requests are in flight.
- **Error**: `errorMessage` ref populated in `catch`; displays an error banner with a Retry button calling `loadData()`.
- **Empty**: Shown when `!isLoading && !errorMessage` and the filtered list is empty (e.g., no tickets, no matching search results, no categories/comments).
- **Success**: Renders the ticket list/table, ticket detail + comment thread, or admin CRUD table.

### 4. Pinia Store vs Local Component State

- **Pinia Store (`stores/auth.ts`)**: Holds `currentUser`, `isLoggedIn`, `isStaff`, `homeRoute`, plus `login`, `setUser`, and `clearUser` actions persisted to `localStorage` (`helpdesk_user`). Shared across `App.vue`, `AppLayout.vue`, `router/index.ts` navigation guards, and every view.
- **Shared Composable (`composables/useToast.ts`)**: Holds the global toast queue read by `PopUp.vue` and triggered from any view.
- **Local Component State**: Page-scoped data (`tickets`, `categories`, `comments`), filter/search inputs, active tabs, loading/error flags, and modal open/close flags stay inside each view so they reset cleanly on route navigation.

### 5. Routing & Guards (`src/router/index.ts`)

- Uses `createWebHistory` with `meta.public` and `meta.roles` checked in `router.beforeEach`.
- Guests on protected routes redirect to `/login`; logged-in users on public routes or unauthorized role routes redirect to `auth.homeRoute` (`/queue` for staff, `/tickets` for clients).

### 6. Validation Locations

- **Current (M1 frontend)**: HTML required attributes and client-side submit checks in `LoginView.vue`, `RegisterView.vue`, `NewTicketView.vue`, `TicketDetailView.vue` (non-empty comments), `CategoriesView.vue`, and `UsersView.vue`.
- **Planned (M2/M3 backend)**: Server-side DTO validation in NestJS (`ValidationPipe` + `class-validator`), since frontend validation can be bypassed with direct HTTP requests.
