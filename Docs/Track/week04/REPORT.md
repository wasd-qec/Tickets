# Week 4 — Project Report

## What Was Asked (W04 Practice Handout — Part E #2–3)

1. Draw wireframes for the main screens of our own project (M1 requirement).
2. Write `docs/components.md` documenting the component tree for each screen: component names, props, emitted events, and which component owns each piece of state.

---

## What We Answered / Project Status (HelpDesk Ticketing)

### 1. Wireframes

Completed and stored in `Docs/Figma/` (5 wireframe screens covering the core HelpDesk views).

### 2. App Shell & Root Tree

- **`App.vue`**: Reads `route.meta.public` and `useAuthStore().isLoggedIn` via `showLayout`. Public routes render `<RouterView />` directly; authenticated routes wrap `<RouterView />` inside `AppLayout.vue`.
- **`AppLayout.vue`**: Owns `pageTitle` and role-based `navLinks` (`CLIENT`: `/tickets`, `/tickets/new`; `TECHNICIAN`: `/queue`, `/claimed_ticket`; `ADMIN`: `/queue`, `/categories`, `/user`), handles logout via `auth.clearUser()`, and renders `RoleBadge` + `PopUp` (toast container).

### 3. Shared Components (Props, Events, State Ownership)

| Component | Props | Emitted Events | State Ownership |
| --- | --- | --- | --- |
| `StatusBadge.vue` | `status: TicketStatus` | None | None (pure `computed` `statusClass` + `label`) |
| `PriorityBadge.vue` | `priority: TicketPriority` | None | None (pure `computed` `priorityClass` + `label`) |
| `RoleBadge.vue` | `role: Role` | None | None (pure `computed` `badgeClass`) |
| `ConfirmModal.vue` | `open: boolean`, `title: string`, `message: string`, `confirmLabel?: string`, `danger?: boolean` | `confirm`, `cancel` | Controlled by parent view (`open` prop) |
| `PopUp.vue` | None | None | Reads shared reactive `toasts` array and `removeToast(id)` from `composables/useToast.ts` |

### 4. Screens & State Ownership (All 10 Routes)

| View | Route | Owned Local State | Child Components Used |
| --- | --- | --- | --- |
| `LandingView.vue` | `/` | None (static entry screen) | None |
| `LoginView.vue` | `/login` | Form fields (`username`, `password`), `errorMessage`, `isSubmitting` (updates `useAuthStore`) | None |
| `RegisterView.vue` | `/Register`, `/register` | Form fields (`username`, `password`), `errorMessage`, `isSubmitting` (updates `useAuthStore`) | None |
| `MyTicketsView.vue` | `/tickets` | `tickets`, `categories`, `isLoading`, `errorMessage`, `activeTab` (`all` / `open` / `closed`) | `StatusBadge`, `PriorityBadge` |
| `NewTicketView.vue` | `/tickets/new` | Form state (`title`, `description`, `categoryId`, `priority`), `categories`, `isSubmitting`, `errorMessage` | None |
| `ClaimedTicketsView.vue` | `/claimed_ticket` | `tickets`, `categories`, `isLoading`, `errorMessage`, `activeTab` | `StatusBadge`, `PriorityBadge` |
| `TicketQueueView.vue` | `/queue` | `tickets`, `categories`, `users`, `viewMode` (`all` / `active` / `completed`), search/status/priority/category filters, `isLoading`, `errorMessage` | `StatusBadge`, `PriorityBadge` |
| `TicketDetailView.vue` | `/tickets/:id` | `ticket`, `comments`, `categories`, `users`, `newComment`, `isLoading`, `errorMessage`, confirm-modal state | `StatusBadge`, `PriorityBadge`, `RoleBadge`, `ConfirmModal` |
| `CategoriesView.vue` | `/categories` | `categories`, `tickets` (for active-ticket counts), form/edit/delete modal state, `isLoading`, `errorMessage` | `ConfirmModal` |
| `UsersView.vue` | `/user` | `users`, create/edit/role/delete modal state, `isLoading`, `errorMessage` | `RoleBadge`, `ConfirmModal` |
