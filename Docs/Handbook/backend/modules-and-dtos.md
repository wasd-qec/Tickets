# Modules & DTOs Reference (`ticket_api/src/`)

Back to [Handbook Index](../README.md) · Prev: [Architecture](./architecture.md) · Next: [Auth & Guards](./auth-and-guards.md) · Related: [Prisma & DB](./prisma-and-db.md)

Every entity has its own folder under `ticket_api/src/` with `*.module.ts`, `*.controller.ts`, `*.service.ts`, and `dto/*.dto.ts`.

---

## 1. Module Inventory

| Folder | Route Prefix | Auth | DTOs | Key Responsibility |
| --- | --- | --- | --- | --- |
| `src/auth/` | `/api/auth` | `register`/`login` public; `me` JWT | `RegisterDto`, `LoginDto` | Password hashing, JWT signing, `JwtAuthGuard`, `RolesGuard`, `@Roles()`, `@CurrentUser()` (`@Global()`) |
| `src/users/` | `/api/users` | JWT + `ADMIN` | `CreateUserDto`, `UpdateUserDto` | Admin CRUD on users; omits `passwordHash`; blocks self-deletion (`400`) |
| `src/categories/` | `/api/categories` | JWT (`ADMIN` for write) | `CreateCategoryDto`, `UpdateCategoryDto` | Category CRUD with active-only `_count.tickets`; blocks delete if referenced (`409`) |
| `src/tickets/` | `/api/tickets` | JWT + role/ownership | `CreateTicketDto`, `UpdateTicketDto`, `TicketQueryDto` | Paginated search/filter (`{ data, total, page, limit, totalPages }`), transactional audit comments & `closedAt` |
| `src/comments/` | `/api/comments` | JWT + role/ownership | `CreateCommentDto` | Comment listing/creation (blocked on `CLOSED`/`CANCELLED`), `ADMIN` delete of non-system comments only |
| `src/prisma/` | *(none)* | — | — | `@Global()` `PrismaService` extending `PrismaClient` (`$connect` / `$disconnect`) |

---

## 2. Exact DTOs per Module (and Why Fields Are Excluded)

### `auth/`
- **`RegisterDto`:** `username` (3–25 chars, `/^[a-zA-Z0-9_]+$/`), `password` (6–25 chars).
  - *Why no `role`?* So a client cannot register themselves as `ADMIN` or `TECHNICIAN` — `AuthService.register()` forces `Role.CLIENT`.
- **`LoginDto`:** `username` (non-empty string), `password` (non-empty string).
  - *Why no minLength here?* Login just checks credentials against `bcrypt.compare`; leaking validation rules isn't needed and invalid attempts return `401`.

### `users/`
- **`CreateUserDto`:** `username` (3–50, regex), `password` (6–100), `role?` (`@IsEnum(Role)`).
  - *Why allow `role?` here?* Only `ADMIN` can call `POST /api/users`.
- **`UpdateUserDto`:** optional `username` (3–50, regex), optional `password` (6–100), optional `role` (`@IsEnum(Role)`).

### `categories/`
- **`CreateCategoryDto`:** `name` (2–100 chars), `description?` (max 500 chars).
- **`UpdateCategoryDto`:** optional `name` (2–100), optional `description` (max 500).
- *Note:* `_count.tickets` is computed by Prisma on read — never accepted on write.

### `tickets/`
- **`CreateTicketDto`:** `title` (max 200), `description?` (max 5000), `priority?` (`TicketPriority`), `categoryId` (`int >= 1`).
  - *Why no `authorId` or `status`?* `authorId` always comes from `@CurrentUser()` (JWT), and `status` defaults to `OPEN` in PostgreSQL.
- **`UpdateTicketDto`:** optional `title`, `description`, `priority`, `status`, `categoryId`, and `assignedToId?: number | null`.
  - *Why `@ValidateIf((_, v) => v !== null)` on `assignedToId`?* So admins can send `{ "assignedToId": null }` to unassign a ticket without `@IsInt()` / `@Min(1)` rejecting `null`.
- **`TicketQueryDto`:** optional `status`, `priority`, `categoryId`, `authorId`, `assignedToId`, `search`, `group` (`'ACTIVE' | 'COMPLETED'`), `page` (`>= 1`), `limit` (`1..100`).
  - *Why `@Type(() => Number)` on numeric query fields?* URL query params like `?categoryId=2&page=1&limit=10` arrive as **strings** (`"2"`, `"1"`, `"10"`). `@Type(() => Number)` converts them before `@IsInt()` runs.

### `comments/`
- **`CreateCommentDto`:** `ticketId` (`int >= 1`), `content` (non-empty, max 5000).
  - *Why no `authorId` or `isSystem`?* `authorId` comes from `@CurrentUser()`, and `isSystem` is forced to `false` server-side so users cannot forge system audit events.

---

## 3. Why Each Decorator / Import Exists

| Package | Decorator / Symbol | Why we use it |
| --- | --- | --- |
| `@nestjs/common` | `ParseIntPipe` | Converts `:id` / `?ticketId=` to a `number` and rejects non-integers with `400` |
| `@nestjs/common` | `HttpCode(HttpStatus.NO_CONTENT)` | Makes `@Delete` return `204` with empty body (REST standard) |
| `@nestjs/common` | `NotFoundException` / `ConflictException` / `BadRequestException` / `ForbiddenException` / `UnauthorizedException` | Return standard `{ statusCode, message, error }` JSON responses (`404` / `409` / `400` / `403` / `401`) |
| `class-validator` | `@IsString`, `@IsNotEmpty`, `@MinLength`, `@MaxLength`, `@Matches` | Enforce text rules and stop empty/oversized/malformed inputs |
| `class-validator` | `@IsInt`, `@Min`, `@Max` | Reject floats, negatives, IDs < 1, and `limit` > 100 |
| `class-validator` | `@IsEnum` / `@IsIn` | Only accept valid Prisma enum values or `'ACTIVE' | 'COMPLETED'` |
| `class-validator` | `@IsOptional` | Skip remaining validators when field is omitted (`undefined`) |
| `class-validator` | `@ValidateIf((_, v) => v !== null)` | Allow explicit `null` while still validating non-null numbers |
| `class-transformer` | `@Type(() => Number)` | Parse string query params into numbers before validation |
| `@nestjs/swagger` | `@ApiTags`, `@ApiBearerAuth`, `@ApiProperty`, `@ApiPropertyOptional` | Group routes, show the lock icon for JWT, and document request/query schemas in `/api/docs` |
