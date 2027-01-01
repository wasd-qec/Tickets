# Authentication, Roles & Ownership (`ticket_api/src/auth/`)

Back to [Handbook Index](../README.md) · Prev: [Modules & DTOs](./modules-and-dtos.md) · Next: [Prisma & DB](./prisma-and-db.md) · Related: [Frontend API & Views](../frontend/api-and-views.md)

Authentication answers **"Who are you?"** (`401`). Authorization answers **"Are you allowed to do this?"** (`403`). Both are enforced on the backend — hiding buttons in Vue is only for UX, never security.

---

## 1. Password Hashing (`bcrypt`)

- **Register / Create / Seed:**
  ```ts
  const passwordHash = await bcrypt.hash(dto.password, 10);
  ```
  - Produces a **one-way** salted hash (`$2b$10$...`). It cannot be reversed back to plaintext.
  - **`10` (cost factor / salt rounds):** Runs $2^{10}$ = 1,024 iterations — fast enough for logins (~50ms) but expensive for brute-force cracking.
  - Even if two users choose the same password, bcrypt embeds a unique random salt in each hash (unlike unsalted SHA-256, which produces identical hashes vulnerable to rainbow tables).
- **Login:**
  ```ts
  const valid = await bcrypt.compare(dto.password, user.passwordHash);
  ```
  Extracts the salt and cost factor from `user.passwordHash`, re-hashes `dto.password`, and compares safely. Both "unknown username" and "wrong password" throw the **same** `401` message (`'Invalid username or password'`) so attackers cannot probe which usernames exist.

---

## 2. JWT (`@nestjs/jwt`)

Configured in `ticket_api/src/auth/auth.module.ts`:

```ts
JwtModule.register({
  secret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production',
  signOptions: {
    expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as never,
  },
})
```

- **Payload signed on login/register:** `{ sub: user.id, username: user.username, role: user.role }`.
- **Important:** A JWT payload is **base64-encoded, not encrypted** — anyone can decode and read it. What protects it is the cryptographic **signature** computed with `JWT_SECRET`. If a student edits `"role": "CLIENT"` to `"role": "ADMIN"`, `jwtService.verifyAsync(token)` throws and `JwtAuthGuard` rejects the request with `401`.
- **Always set a strong `JWT_SECRET` in production** (never rely on the dev fallback string).

---

## 3. Guards & Decorators

1. **`JwtAuthGuard` (`src/auth/jwt-auth.guard.ts`):**
   - Reads `request.headers.authorization` and checks it starts with `'Bearer '`.
   - Calls `this.jwtService.verifyAsync<JwtPayload>(token)`.
   - Attaches `request.user = { id: payload.sub, username: payload.username, role: payload.role }`.
   - Throws `UnauthorizedException` (`401`) on missing, malformed, tampered, or expired tokens.
2. **`@CurrentUser()` (`src/auth/current-user.decorator.ts`):**
   - Custom NestJS param decorator returning `request.user` cleanly to controller methods (so you don't repeat `@Req() req`).
3. **`@Roles(...roles)` (`src/auth/roles.decorator.ts`):**
   - Stores allowed roles on the route handler or controller via `SetMetadata(ROLES_KEY, roles)`.
4. **`RolesGuard` (`src/auth/roles.guard.ts`):**
   - Uses `Reflector.getAllAndOverride<Role[]>(ROLES_KEY, [context.getHandler(), context.getClass()])` so a method-level `@Roles(...)` overrides a class-level one if both exist.
   - If no `@Roles(...)` is set, returns `true` (any logged-in user).
   - If `user.role` is not in `requiredRoles`, throws `ForbiddenException` (`403`).
- **Guard order matters:** Always write `@UseGuards(JwtAuthGuard, RolesGuard)` — `JwtAuthGuard` **must** run first to populate `request.user` before `RolesGuard` reads `request.user.role`.

---

## 4. Role & Ownership Matrix

| Resource | Action | `CLIENT` | `TECHNICIAN` | `ADMIN` |
| --- | --- | --- | --- | --- |
| `/api/auth` | `register` / `login` | Public | Public | Public |
| `/api/auth/me` | `GET` | Own profile | Own profile | Own profile |
| `/api/users/*` | All | `403` | `403` | Allowed (no self-delete `400`) |
| `/api/categories` | `GET` / `GET :id` | Allowed | Allowed | Allowed |
| `/api/categories` | `POST` / `PATCH` / `DELETE` | `403` | `403` | Allowed (`409` if referenced) |
| `/api/tickets` | `GET` | Own only (`authorId = user.id` forced) | All | All |
| `/api/tickets/:id` | `GET` | Own only (`403` otherwise) | All | All |
| `/api/tickets` | `POST` | Allowed (`authorId = user.id`) | Allowed | Allowed |
| `/api/tickets/:id` | `PATCH` | Cancel own `OPEN` ticket only (`403` otherwise) | Claim unassigned or update own assigned (`403` on others') | Any field incl. reassign |
| `/api/tickets/:id` | `DELETE` | `403` | `403` | Allowed (cascades comments) |
| `/api/comments` | `GET ?ticketId=` | Own ticket only (`assertReadTicketAccess`) | Any ticket | Any ticket |
| `/api/comments` | `POST` | Own active ticket (`assertTicketAccess`) | Own assigned active ticket (`403` otherwise) | Any active ticket (`400` if closed/cancelled) |
| `/api/comments/:id` | `DELETE` | `403` | `403` | Non-system only (`400` if `isSystem: true`) |

*Notice the split in `CommentsService`:* `findByTicket` uses `assertReadTicketAccess` so technicians can open and **read** unassigned tickets without getting a `403`, while `create` uses `assertTicketAccess` so technicians must claim a ticket before **posting** comments.

---

## 5. `401` vs `403` & Token Storage Trade-off

- **`401 Unauthorized`:** Not logged in / missing, invalid, or expired token.
- **`403 Forbidden`:** Logged in, valid token, but wrong role or not the resource owner.
- **Why `localStorage` + `Authorization: Bearer`?**
  - **Protects against CSRF:** Browsers never automatically attach `localStorage` values or custom `Authorization` headers to cross-site requests (unlike cookies).
  - **Trade-off — XSS exposure:** JavaScript can read `localStorage`. That is mitigated by Vue's default HTML escaping (`{{ }}`), avoiding `v-html`, and validating all inputs on the API with `ValidationPipe`.
