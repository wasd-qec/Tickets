# Frontend API Layer & Key View Flows

Back to [Handbook Index](../README.md) · Prev: [Vue Imports & Why](./vue-imports-why.md) · Related: [Auth & Guards](../backend/auth-and-guards.md) · [Modules & DTOs](../backend/modules-and-dtos.md)

---

## 1. `src/services/api.ts` — Single HTTP Gateway

```ts
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'
const TOKEN_KEY = 'helpdesk_token'
```

- **Why `import.meta.env.VITE_API_URL`?**
  - In local dev (`npm run dev`), it falls back to `http://localhost:3000/api` (calling NestJS directly with CORS).
  - In Docker (`ticket_web/Dockerfile`), `VITE_API_URL=/api` is compiled in so requests go to the same Nginx origin and get proxied to `http://api:3000/api/`.
- **Why `Authorization: Bearer ${token}` is added in `request<T>()`:** It is the **only** place in the app that attaches the token, so no individual view can forget it.
- **Error parsing (`!response.ok`):** NestJS `ValidationPipe` returns `message` as a `string[]`, while `HttpException` returns a `string`. `request<T>()` handles both (`Array.isArray(errBody.message) ? errBody.message.join(', ') : errBody.message`) and throws a readable `Error`.
- **Why `response.status === 204` returns early:** `DELETE` endpoints return `204 No Content` with an empty body; calling `response.json()` on an empty body throws a syntax error.
- **Query string builder (`getTickets`):**
  ```ts
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value))
    }
  }
  ```
  Automatically URL-encodes spaces/special characters in `search` and omits unset filters, returning `Promise<PaginatedTickets>` (`{ data, total, page, limit, totalPages }`).

---

## 2. Key End-to-End Flows

### Login & Session Restore
1. User submits `LoginView.vue` → `handleLogin()` validates non-empty fields → calls `auth.login(username, password)`.
2. `stores/auth.ts` calls `loginApi` (`POST /api/auth/login`), saves `res.accessToken` under `localStorage['helpdesk_token']`, stores `res.user` in `currentUser`, and returns `res.user`.
3. `LoginView.vue` navigates to `auth.homeRoute` (`CLIENT` → `/tickets`; `TECHNICIAN` / `ADMIN` → `/queue`).
4. **On page refresh:** `main.ts` calls `await auth.initAuth()` → `getMeApi()` (`GET /api/auth/me` with the stored Bearer token) → restores `currentUser`, or calls `clearUser()` if the token is missing/expired/invalid.

### Ticket Queue (Server-Side Search, Filter & Pagination)
- `TicketQueueView.vue` sends `{ group, status, priority, categoryId, search, page, limit: 10 }` to `getTickets(...)`.
- PostgreSQL performs filtering, search, sorting (`updatedAt DESC`), and paging.
- The view renders `res.data` directly and drives **Prev / Next** buttons with `res.totalPages`.
- Displays `t.assignedTo?.username` and `t.category?.name` from the embedded Prisma relations (never calls `getUsers()`).

### Ticket Detail & Discussion (`TicketDetailView.vue`)
- `loadingData()` runs `Promise.all([getTicketById, getCommentsByTicket, getCategories, isAdmin ? getUsers : Promise.resolve([])])`.
  - Notice `getUsers()` is only called when `isAdmin` is true, avoiding a `403` error for clients and technicians.
- **No duplicate system comments:** `handleTicketUpdate(patch)` calls `updateTicket(id, patch)` and then re-fetches `comments.value = await getCommentsByTicket(id)` so the `isSystem: true` audit comments created inside `TicketsService.update`'s `$transaction` appear cleanly.
- **Role-based UI:**
  - `CLIENT`: Sees **Cancel Ticket** button only when `ticket.status === 'OPEN'`; gets `403` screen if trying to open another client's ticket.
  - `TECHNICIAN`: If another tech owns the ticket (`isOtherTech`), shows a view-only banner, hides the Staff Actions sidebar (`canStaffAct`), and hides the comment box (`canPostComment`). Unassigned tickets remain readable (`assertReadTicketAccess`) and show **Claim Ticket**.
  - `ADMIN`: Sees full Staff Actions including the **Assignee** dropdown (filtered to `role === 'TECHNICIAN'`), **Delete Comment** (non-system only), and **Delete Ticket**.
  - Non-system comments display `<RoleBadge v-if="c.author?.role" :role="c.author.role" />` beside the author's name.

### Client & Admin Views
- **`MyTicketsView.vue`:** Calls `getTickets({ limit: 100 })` (backend already scopes `CLIENT` to own tickets) and reads `res.data`.
- **`ClaimedTicketsView.vue`:** Calls `getTickets({ assignedToId: auth.currentUser?.id, limit: 100 })`, reads `res.data`, and renders the `Mytickets` computed list with `ALL` / `OPEN` / `COMPLETED` tabs and an empty-state box.
- **`CategoriesView.vue`:** Reads active usage directly from `cat._count?.tickets ?? 0` (no extra `getTickets()` call) and disables delete when in use.
- **`UsersView.vue`:** Admin CRUD for accounts/roles; disables self-delete via `isSelf(user)` (also enforced server-side in `UsersService.remove`).
