# Week 8 — Project Report (M3 Integrated App)

## What Was Asked (W08 Practice Handout — Part E)

1. `User` model with a role and ownership relations.
2. Register and login with password hashing and JWT; `JwtAuthGuard` and `RolesGuard`.
3. Ownership checks in services wherever a user changes data.
4. Vue app connected to the real API with auth store, token sent in one place, login page, and route guards.
5. Updated API contract documenting auth, roles, and `403` rules.

## What We Built (HelpDesk Ticketing)

- **Auth & hashing:** `AuthModule` (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`) using `bcrypt` (`10` salt rounds) and `@nestjs/jwt`.
- **Guards & ownership:** `JwtAuthGuard`, `RolesGuard`, `@Roles()`, and `@CurrentUser()` across `users`, `categories`, `tickets`, and `comments` (`TicketsService` and `CommentsService` enforce client ownership and technician assignment rules; `UsersService.remove` blocks self-deletion).
- **Frontend cutover:** `ticket_web/src/services/api.ts` targets `http://localhost:3000/api` and attaches `Authorization: Bearer <token>` from `localStorage` (`helpdesk_token`); `useAuthStore` manages `login`, `register`, `initAuth`, and `clearUser`; mock `json-server` and `db.json` were removed.
- **Docs:** `Docs/M3/M3.md`.
