# Frontend Architecture (`ticket_web/`)

Back to [Handbook Index](../README.md) · Next: [Vue Imports & Why](./vue-imports-why.md) · Related: [API & Views](./api-and-views.md) · [Auth & Guards](../backend/auth-and-guards.md) · [TS/JS Patterns](../syntax/ts-js-patterns.md)

`ticket_web/` is a Vue 3 + Vite + TypeScript Single Page Application (SPA). Each folder under `src/` has one responsibility so views stay readable and API/auth logic is never copy-pasted.

---

## 1. Folder Structure & Why It Exists

| Folder / File | Purpose | Why separate? |
| --- | --- | --- |
| `src/Data/` | TypeScript types (`User.ts`, `Ticket.ts`, `Categories.ts`, `Comment.ts`) | Mirrors the NestJS/Prisma JSON contracts; stores foreign key IDs plus optional hydrated objects (`category?: Category`, `author?: User`) |
| `src/services/api.ts` | Single HTTP wrapper (`request<T>`) + endpoint helpers | One place for `BASE_URL`, Bearer token header, error parsing, and `204` handling — views never call raw `fetch(...)` |
| `src/stores/auth.ts` | Pinia store (`useAuthStore`) | Holds global login session shared by `AppLayout`, `router.beforeEach`, and every view |
| `src/router/index.ts` | Route map + typed `RouteMeta` + navigation guards | Centralizes URL mapping, lazy loading (`() => import(...)`), and client-side role redirects |
| `src/components/` | Reusable UI (`AppLayout`, `ConfirmModal`, `StatusBadge`, `PriorityBadge`, `RoleBadge`, `PopUp`) | Avoids duplicating modals, badges, and navbar markup across views |
| `src/composables/useToast.ts` | Shared reactive notification helper | Lets any view trigger toast banners without prop-drilling |
| `src/utils/lookups.ts` | Pure helper functions (`getCategoryName`, etc.) | Reusable fallback lookups outside templates |
| `src/views/` | One `.vue` file per page/route | Keeps page-specific forms, loading/empty/error states, and layout isolated |
| `src/assets/main.css` | Global CSS custom properties (`--primary`, `--surface`, `--border`, `--badge-*`) | Consistent colors, spacing, and shadows across all scoped styles |

---

## 2. Store State (Pinia) vs Component State (`ref`)

- **Pinia store (`useAuthStore`):** Holds only **global cross-route state** (`currentUser`, `isLoggedIn`, `isStaff`, `homeRoute`) needed simultaneously by multiple views, `AppLayout.vue`, and `router.beforeEach`.
- **Component state (`ref` / `computed`):** Holds **temporary, page-specific UI state** (form inputs, validation errors, search text, filter dropdowns, modal flags, loading/error banners). Keeping it local prevents global clutter and automatically resets it when leaving the page.

---

## 3. `src/main.ts` Bootstrap Order

```ts
async function bootstrap() {
  const app = createApp(App)
  const pinia = createPinia()

  app.use(pinia)
  const auth = useAuthStore(pinia)
  await auth.initAuth()

  app.use(router)
  app.mount('#app')
}

bootstrap()
```

- **Why `await auth.initAuth()` runs *before* `app.use(router)`:** On a hard page refresh, `localStorage` still has `helpdesk_token`, but Pinia's `currentUser` starts as `null`. If `app.use(router)` ran first, `router.beforeEach` would see `auth.isLoggedIn === false` and redirect you back to `/login` before `GET /api/auth/me` finished.
- **Why `useAuthStore(pinia)` passes `pinia` explicitly:** Outside a component's `<script setup>`, passing the `pinia` instance ensures the store binds cleanly before the app is mounted.

---

## 4. Path Alias (`@/`) & Imports

- `@/` maps directly to `ticket_web/src/` (configured in Vite and `tsconfig.app.json`), so you write `@/services/api` instead of fragile `../../services/api`.
- Unlike `ticket_api/` (which runs compiled ESM directly in Node and needs `.js` extensions), **Vite** bundles `ticket_web/`, so frontend imports omit file extensions (except `.vue`).
