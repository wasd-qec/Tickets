# Vue, Pinia & Router Imports — What and Why

Back to [Handbook Index](../README.md) · Prev: [Architecture](./architecture.md) · Next: [API & Views](./api-and-views.md) · Related: [TS/JS Patterns](../syntax/ts-js-patterns.md)

This guide explains **why** each import is chosen in this specific project — not just its textbook definition.

---

## 1. From `'vue'`

### `ref` — Mutable Reactive State
Use `ref` for values that **change over time** and must re-render the template when updated:
- Form inputs (`username`, `password`, `title`, `description`)
- Fetched API data (`tickets`, `categories`, `comments`, `users`)
- UI flags (`isLoading`, `errorMessage`, `showCancelTicketConfirm`, `commentToDelete`)

- **`.value` rule:** Inside `<script setup>`, read/write via `.value` (`isLoading.value = true`). Inside `<template>`, Vue unwraps refs automatically (`v-if="isLoading"`).
- **Shadowing gotcha (seen in `TicketDetailView.vue`):**
  ```ts
  const ticket = ref<Ticket | null>(null)
  function canPostComment(ticket: Ticket) { // parameter shadows the outer ref!
    return ticket.status !== 'CLOSED' // plain Ticket object — NO .value here
  }
  ```

### `computed` — Derived State
Use `computed` whenever a value can be **calculated from existing state**. Vue caches the result and recalculates only when its dependencies change.
- In `useAuthStore`: `isLoggedIn`, `isStaff`, `homeRoute` derive from `currentUser`.
- In `TicketDetailView.vue`: `isAdmin`, `technicians` (filtered to `role === 'TECHNICIAN'`), `isOtherTech`, `canStaffAct`, `canClientCancel`.
- In `ClaimedTicketsView.vue`: `Mytickets` filters by `assignedToId` and `activeTab`.
- *Why not another `ref`?* Storing derived data in a separate `ref` forces you to manually keep two variables in sync.

### `watch` — Side Effects When State Changes
Use `watch` when changing a reactive value should trigger an **async action** (like calling the API), not just compute a value.
- In `TicketQueueView.vue`:
  - Watching `[activeToggle, statusFilter, priorityFilter, categoryFilter]` resets to page `1` and calls `fetchTickets()`.
  - Watching `currentPage` calls `fetchTickets()` for the new page.
  - Watching `search` uses **debounce** (`clearTimeout(searchTimer); searchTimer = setTimeout(..., 300)`) so typing `"printer"` sends **one** API request after you pause, not seven.

### `onMounted` — Initial Data Fetch
Runs once after the component is inserted into the DOM. Used for `loadingData()` / `loadUsers()` / `loadData()` so the template renders its loading spinner immediately instead of blocking component setup.

---

## 2. From `'pinia'`

### `defineStore` (Setup Store Syntax)
```ts
export const useAuthStore = defineStore('auth', () => {
  const currentUser = ref<User | null>(null)
  const isLoggedIn = computed(() => currentUser.value !== null)
  function clearUser() { ... }
  return { currentUser, isLoggedIn, clearUser }
})
```
- Uses the exact same `ref` / `computed` / `function` syntax as `<script setup>`.
- Only global session auth lives in Pinia (see [Architecture](./architecture.md)).

---

## 3. From `'vue-router'`

| Import | Where it's used | Why this one? |
| --- | --- | --- |
| `createRouter`, `createWebHistory` | `src/router/index.ts` | Creates clean URLs (`/tickets/5`) using the browser History API instead of `/#/tickets/5` |
| `useRoute()` | `TicketDetailView.vue`, `AppLayout.vue` | **Reads** the *current* route (`route.params.id`, `route.path`) |
| `useRouter()` | `LoginView.vue`, `MyTicketsView.vue`, etc. | **Navigates** programmatically (`router.push(auth.homeRoute)`, `router.back()`) |
| `RouterLink` | `LandingView.vue`, `LoginView.vue`, `AppLayout.vue` | Client-side navigation without reloading the page (unlike `<a href>`, which wipes in-memory Pinia state) |

### Declaration Merging (`RouteMeta`)
In TypeScript, `to.meta` starts untyped (`unknown`). Adding this block in `src/router/index.ts` teaches TypeScript exactly what fields live on `meta`:

```ts
declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean
    roles?: Role[]
  }
}
```
- `roles` is always an array (`['CLIENT']`, `['ADMIN', 'TECHNICIAN']`) so `router.beforeEach` can uniformly call `allowedRoles.includes(auth.currentUser.role)`.
- Lazy-loaded routes (`component: () => import('@/views/TicketQueueView.vue')`) split each page into its own JS chunk so initial load stays small.

---

## 4. Compiler Macros (`defineProps`, `defineEmits`) & SFC Tags

- **`defineProps` & `defineEmits`** need **no import** inside `<script setup>`.
  - `RoleBadge.vue` uses `defineProps<{ role: Role }>()` to receive the role pill value.
  - `ConfirmModal.vue` receives `open`, `title`, `message`, `confirmLabel`, `danger` via props and notifies the parent with `@confirm` / `@cancel` emits (keeping the modal reusable for deleting tickets, cancelling tickets, deleting comments, categories, and users).
- **`<script setup lang="ts">`** removes boilerplate `export default` / `return` blocks and enforces strict TypeScript.
- **`<style scoped>`** automatically scopes CSS classes to that component so `.card` or `.btn-primary` in one view never breaks another view.
