# Unit & E2E Testing (`ticket_api/`)

Back to [Handbook Index](../README.md) · Related: [Backend Architecture](../backend/architecture.md) · [Auth & Guards](../backend/auth-and-guards.md) · [Commands Cheat Sheet](../ops/commands.md)

---

## 1. Unit Tests vs E2E Tests

| Aspect | Unit Tests (`npm test`) | E2E Tests (`npm run test:e2e`) |
| --- | --- | --- |
| **Files** | `src/**/*.spec.ts` (`vitest.config.ts`) | `test/*.e2e-spec.ts` (`vitest.config.e2e.ts`) |
| **Database** | **None** — `PrismaService` is mocked with `vi.fn()` | **Real PostgreSQL** (via Docker or CI service) |
| **HTTP layer** | **None** — calls service methods directly | **Real NestJS HTTP app** via Supertest |
| **Speed** | Fast (~2s) | Slower (boots app + hits DB) |
| **Catches** | Wrong business rules, missing `403`/`400`/`409` checks, wrong Prisma query args | Broken guards, missing `ValidationPipe`, wrong `/api` prefix, SQL constraint / cascade bugs, real `401`/`403`/`409`/`400` responses |

Both configs set `resolve: { tsconfigPaths: true }` (Vitest/Vite 8) and keep `.spec.ts` vs `.e2e-spec.ts` separated so running `npm test` never tries to connect to PostgreSQL.

---

## 2. How Unit Tests Work (Arrange–Act–Assert)

Every unit test follows three steps:
1. **Arrange:** Tell the fake `prisma` object what to return (`mockResolvedValue(...)`).
2. **Act:** Call the service method directly.
3. **Assert:** Check the return value, thrown exception (`rejects.toBeInstanceOf(...)`), or arguments sent to Prisma (`toHaveBeenCalledWith(...)`, `not.toHaveBeenCalled()`).

### Mocking `PrismaService` & `$transaction`
- Mock only the Prisma methods the service actually calls using `vi.fn()`, then pass `prisma as unknown as PrismaService` into `new TicketsService(...)`.
- In `tickets.service.spec.ts`, `$transaction` handles **both** forms used by `TicketsService`:
  ```ts
  $transaction: vi.fn(async (arg: unknown) => {
    if (typeof arg === 'function') {
      return arg(prisma); // interactive form: update()
    }
    return Promise.all(arg as Promise<unknown>[]); // array form: findAll()
  })
  ```
- In `prisma.service.spec.ts`, `vi.spyOn(service, '$connect').mockResolvedValue()` tests lifecycle hooks without opening a real socket.

### Unit Test Files in This Repo

| File | What it verifies |
| --- | --- |
| `src/auth/auth.service.spec.ts` | Password hashing + forced `Role.CLIENT` on `register`; valid `login` vs `401` on unknown user / wrong password; `me` vs `404` |
| `src/tickets/tickets.service.spec.ts` | `CLIENT` forced `authorId`, search filter, `limit` cap at `100`, `403` on another client's ticket, `404` when missing, client cancel own `OPEN` only, `403` on other tech's ticket, transactional `isSystem: true` comment + `closedAt` |
| `src/comments/comments.service.spec.ts` | `400` on `CLOSED`/`CANCELLED` tickets, `403` on another client's ticket, `400` when deleting `isSystem: true` comments |
| `src/categories/categories.service.spec.ts` | `409 ConflictException` when referenced by tickets; deletes cleanly when count is `0` |
| `src/users/users.service.spec.ts` | `400 BadRequestException` on self-delete; deletes another user cleanly |
| `src/prisma/prisma.service.spec.ts` | `onModuleInit` calls `$connect`; `onModuleDestroy` calls `$disconnect` |
| `src/app.controller.spec.ts` | Starter root controller returns `"Hello World!"` |

---

## 3. How E2E Tests Work (`ticket_api/test/`)

### `test/test-app.ts` — Shared Bootstrap Helper
`createTestApp()` compiles `AppModule` and applies the **exact same global setup** as `src/main.ts`:
- `app.setGlobalPrefix('api')`
- `app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))`
- `app.useGlobalFilters(new PrismaExceptionFilter())`

*Why this matters:* If you omit those lines in tests, routes won't match `/api/...`, DTO validation won't run, and Prisma constraint errors (`P2002`, `P2025`, `P2003`) will return raw `500` instead of `409`/`404`/`400`.

### `test/app.e2e-spec.ts`
Smoke test verifying `GET /api` returns `200 "Hello World!"`.

### `test/tickets-auth.e2e-spec.ts`
- Uses a short `runId = String(Date.now()).slice(-6)` so generated usernames (`e2e_${runId}_a`) stay unique **and** under `RegisterDto`'s 25-character limit.
- Logs in as seeded `admin` and `tech` in `beforeAll`.
- Tests auth (`register` `201` / duplicate `409` / short password `400`, `login` `200` / wrong password `401`, `me` `200` / no token `401`), roles/ownership (`users` `403`/`200`, `categories` `403`/`201`/`204`, `tickets` `403` for Client B & priority escalation), search/filter/pagination (`limit=10`), and comments (active `201`, cancelled `400`, delete `isSystem: true` `400`, client cancel `IN_PROGRESS` `403`).
- Deletes all test-created tickets, categories, and users in `afterAll` via `PrismaService` so seeded data stays clean.

*(Tip: E2E tests need PostgreSQL running — start with `docker compose up -d postgres` before running `npm run test:e2e`.)*
