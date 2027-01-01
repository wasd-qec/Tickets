# Backend Architecture (`ticket_api/`)

Back to [Handbook Index](../README.md) · Next: [Modules & DTOs](./modules-and-dtos.md) · Related: [Auth & Guards](./auth-and-guards.md) · [Prisma & DB](./prisma-and-db.md) · [TS/JS Patterns](../syntax/ts-js-patterns.md)

NestJS splits every feature into small, focused files instead of dumping routes, validation, SQL, and permissions into one big file. Each layer has one job, which makes bugs easier to find and services easy to unit-test without spinning up HTTP.

---

## 1. HTTP Request Lifecycle

Every request to `ticket_api` flows through these layers in order:

```text
HTTP Request (from browser / Swagger / curl / Supertest)
  → CORS check (main.ts: enableCors)
  → JwtAuthGuard (verifies Bearer JWT, sets request.user)
  → RolesGuard (checks @Roles(...) metadata vs request.user.role)
  → ValidationPipe / ParseIntPipe (validates & converts DTOs and :id params)
  → Controller (reads params/body/user, calls service, sets HTTP status)
  → Service (enforces ownership & business rules, runs Prisma queries/transactions)
  → PrismaClient → PostgreSQL 16
  → On error: HttpException or PrismaExceptionFilter → consistent JSON { statusCode, message, error }
  → JSON Response
```

---

## 2. Role of Each File / Layer

### `src/main.ts` — App Bootstrap

Configures global behavior before the server starts listening:

| Line / Call | Why it exists | What breaks without it |
| --- | --- | --- |
| `import 'dotenv/config'` | Loads `ticket_api/.env` into `process.env` at startup | `DATABASE_URL`, `PORT`, `JWT_SECRET`, and `CORS_ORIGIN` are `undefined` |
| `app.setGlobalPrefix('api')` | Prefixes every route with `/api` (e.g. `/api/tickets`) | Frontend and Nginx proxy (`/api/`) get `404 Not Found` |
| `app.enableCors({ origin })` | Sends `Access-Control-Allow-Origin` for `CORS_ORIGIN` | Browser blocks Vue on `localhost:5173` from reading responses from `localhost:3000` |
| `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` | Strips unknown keys, rejects extra fields with `400`, converts query strings into DTO types | Clients could send forged fields (`role: 'ADMIN'`, `isSystem: true`), and `?page=2` stays a string `"2"` |
| `app.useGlobalFilters(new PrismaExceptionFilter())` | Turns Prisma error codes into clean HTTP errors | Duplicate usernames or missing rows crash as raw `500 Internal Server Error` |
| `SwaggerModule.setup('api/docs', ...)` | Serves interactive OpenAPI docs at `/api/docs` | No interactive API docs for M4/grading |

### `*.module.ts` — Dependency Injection Boundary

Groups related controllers and services so NestJS knows what to create and inject:

- **`imports`:** Other modules whose exported providers this module needs.
- **`controllers`:** HTTP route classes handled by this module.
- **`providers`:** Injectable services/guards (`@Injectable()`) created **once** as singletons by NestJS's DI container.
- **`exports`:** Providers other modules are allowed to inject.
- **Why controllers never call `new TicketsService()`:** NestJS instantiates `TicketsService` once at startup and passes it into `TicketsController`'s constructor (and lets unit/e2e tests swap in mocks).
- **Why `PrismaModule` and `AuthModule` use `@Global()`:** Almost every module needs `PrismaService`, `JwtAuthGuard`, `RolesGuard`, and `JwtModule`. Marking those two modules `@Global()` avoids repeating them in every module's `imports: []` array.

### `*.controller.ts` — HTTP Layer Only

- Maps URLs and verbs (`@Controller('tickets')`, `@Get()`, `@Get(':id')`, `@Post()`, `@Patch(':id')`, `@Delete(':id')`).
- Converts `:id` path strings to integers with `ParseIntPipe` (returning `400 Bad Request` on `/tickets/abc`).
- Sets status codes (e.g., `@HttpCode(HttpStatus.NO_CONTENT)` on `@Delete` so it returns `204`, and `@HttpCode(HttpStatus.OK)` on `POST /api/auth/login` instead of NestJS's default `201`).
- Extracts `@Body()`, `@Query()`, `@Param()`, and `@CurrentUser()`.
- Delegates all logic immediately to its service.

### `*.service.ts` — Business Rules & Data Access

- Owns validation against database state (does `categoryId` exist? is the ticket `CLOSED`?).
- Enforces **ownership checks** (Client A cannot read or cancel Client B's ticket).
- Runs Prisma queries and `$transaction(...)` blocks.
- Throws NestJS HTTP exceptions (`NotFoundException` `404`, `ConflictException` `409`, `BadRequestException` `400`, `ForbiddenException` `403`, `UnauthorizedException` `401`).
- Keeping logic here instead of in controllers makes it reusable and easy to unit-test with a mocked `PrismaService` (see [Unit & E2E Testing](../testing/unit-and-e2e.md)).

### `dto/*.dto.ts` — Input Contracts

- Classes decorated with `class-validator`, `class-transformer`, and `@nestjs/swagger`.
- Define the exact shape allowed into each endpoint (never accept raw `any` or Prisma input types directly).
- See [Modules & DTOs](./modules-and-dtos.md) for every DTO in this repo.

### `src/common/` — Shared Helpers

- **`selects/user-select.ts` (`USER_SELECT`):** Single shared Prisma `select` object excluding `passwordHash` from every query.
- **`filters/prisma-exception.filter.ts` (`PrismaExceptionFilter`):** Catches `Prisma.PrismaClientKnownRequestError` and returns consistent JSON:
  - `P2002` (unique constraint violation, e.g. duplicate username or category name) → `409 Conflict`
  - `P2025` (record not found) → `404 Not Found`
  - `P2003` (foreign key constraint failed) → `400 Bad Request`
  - Anything else → `500 Internal Server Error` (hiding internal stack traces/SQL)
