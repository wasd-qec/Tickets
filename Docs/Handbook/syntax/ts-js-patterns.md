# TypeScript & JavaScript Patterns Used in This Project

Back to [Handbook Index](../README.md) · Related: [Backend Architecture](../backend/architecture.md) · [Vue Imports & Why](../frontend/vue-imports-why.md)

Every unusual or shorthand syntax you will see in `ticket_api/` and `ticket_web/`, explained with real examples from the repo.

---

## 1. `...` — Spread & Rest Operator

The same three dots do two opposite jobs depending on where they appear:

- **Spread (unpacking)** — copies properties from an object or items from an array into a new one.
  - Merging headers in `ticket_web/src/services/api.ts`:
    ```ts
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    }
    ```
    If `token` exists, `{ Authorization: ... }` is unpacked into `headers`. If not, `{}` (nothing) is unpacked. Caller `options?.headers` comes last so it can override defaults.
  - Conditional fields in `ticket_api/src/tickets/tickets.service.ts`:
    ```ts
    data: {
      title: dto.title.trim(),
      ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
    }
    ```
    Only includes `priority` when the caller actually sent it; otherwise omits the key so Prisma applies `@default(MEDIUM)`.
- **Rest (collecting)** — gathers multiple arguments into an array.
  - In `ticket_api/src/auth/roles.decorator.ts`:
    ```ts
    export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
    ```
    Lets you call `@Roles(Role.ADMIN)` or `@Roles(Role.ADMIN, Role.TECHNICIAN)` and turns the arguments into `Role[]`.

---

## 2. `??` — Nullish Coalescing

Returns the right side **only** when the left side is `null` or `undefined`.

```ts
// ticket_web/src/views/ClaimedTicketsView.vue
{{ t.category?.name ?? getCategoryName(categories, t.categoryId) }}

// ticket_api/src/main.ts
await app.listen(process.env.PORT ?? 3000);
```

- **Why `??` instead of `||`?** `||` falls back on *any* falsy value (`0`, `""`, `false`), which causes bugs when `0` or `""` is valid (e.g., `count ?? 0` keeps `0`; `limit ?? 100` won't silently swallow `0`).

---

## 3. `?.` — Optional Chaining

Stops and returns `undefined` instead of crashing with `Cannot read properties of undefined` if the left side is `null` or `undefined`.

```ts
auth.currentUser?.role          // undefined if logged out (currentUser is null)
query.search?.trim()            // undefined if no search param was sent
authHeader?.startsWith('Bearer ') // undefined if Authorization header is missing
```

Often paired with `??`: `t.author?.username ?? \`User #${t.authorId}\``.

---

## 4. `?` in Types vs Ternary `cond ? a : b`

The question mark has two unrelated meanings:

- **Optional property (in TypeScript types / interfaces / DTOs):**
  ```ts
  description?: string // field may be omitted (string | undefined)
  ```
- **Ternary operator (inline `if / else` expression):**
  ```ts
  const authorId = user.role === Role.CLIENT ? user.id : query.authorId;
  // reads: if user is CLIENT, use user.id; otherwise use query.authorId
  ```

---

## 5. `as const` — Const Assertion

Locks an object's properties to their exact literal values and makes them `readonly`.

```ts
// ticket_api/src/common/selects/user-select.ts
export const USER_SELECT = {
  id: true,
  username: true,
  role: true,
  createdAt: true,
} as const;
```

- **Why Prisma needs it:** Without `as const`, TypeScript widens `id: true` to `id: boolean`. Prisma's generated types require literal `true` to accurately know which columns were selected (and exclude `passwordHash` from the returned type).

---

## 6. `import type` — Type-Only Imports

Imports a TypeScript type/interface that is **completely erased** when compiled to JavaScript.

```ts
import type { User } from '@/Data/User'
import type { Role } from '@prisma/client'
```

- **Why use it:** `tsconfig` uses `isolatedModules: true` and Node uses native ESM. If you import a type as a regular value import, Vite/Node may warn or try to resolve a runtime export that doesn't exist.

---

## 7. `.js` Extensions in `.ts` Imports (`ticket_api/` only)

```ts
// Inside ticket_api/src/tickets/tickets.service.ts
import { PrismaService } from '../prisma/prisma.service.js';
```

- **Why `.js` when the file is `.ts`?** `ticket_api/package.json` has `"type": "module"` and `tsconfig.json` has `"moduleResolution": "nodenext"`. TypeScript does **not** rewrite import specifiers when compiling to `dist/`, so Node requires the compiled `.js` filename in the import path. TypeScript automatically maps `.js` back to `.ts` while type-checking.
- *(In `ticket_web/`, Vite bundles everything, so you don't write `.js` extensions and you use the `@/` alias instead.)*

---

## 8. Generics (`<T>`)

A type placeholder filled in by whoever calls the function.

```ts
// ticket_web/src/services/api.ts
export async function request<T>(endpoint: string, options?: RequestInit): Promise<T>
// Calling it:
export const getCategories = () => request<Category[]>('/categories')
```

- `<T>` lets one `request` helper stay strictly typed for every endpoint (`User[]`, `Ticket`, `PaginatedTickets`, `void`).
- In Vue: `ref<User | null>(null)` means the ref can hold either a `User` or `null`.

---

## 9. Common Utility Types

| Utility | Example in repo | What it means |
| --- | --- | --- |
| `Partial<T>` | `updateTicket(id, data: Partial<Ticket>)` | Every property of `Ticket` becomes optional (good for `PATCH`) |
| `Record<K, V>` | `Record<'ACTIVE' \| 'COMPLETED', TicketStatus[]>` | An object with exact keys `K` and values of type `V` |
| `ReturnType<typeof fn>` | `ReturnType<typeof vi.fn>` in `*.spec.ts` | Reuses the exact return type of `vi.fn` without writing it out |
| `Omit<T, K>` | `Omit<Comment, 'id'>` | Same shape as `T`, minus the listed key(s) `K` |

---

## 10. `async` / `await` & `Promise.all([...])`

- **`async` / `await`:** Pauses inside the function until an asynchronous operation (DB query, `fetch`, `bcrypt.hash`) finishes, while keeping the server responsive for other requests.
- **`Promise.all([...])`:** Runs independent promises **at the same time** instead of one after another:
  ```ts
  // ticket_api/src/tickets/tickets.service.ts
  const [category, author] = await Promise.all([
    this.prisma.category.findUnique({ where: { id: dto.categoryId }, select: { id: true } }),
    this.prisma.user.findUnique({ where: { id: user.id }, select: { id: true } }),
  ]);
  ```
- **Returning a Promise without `await`:** If `return this.prisma.ticket.create(...)` is the last line of a method, NestJS automatically awaits the returned Promise (you only need `await` if you inspect the result or handle errors inside `try/catch`).

---

## 11. Array Destructuring & Object Shorthand

- **Array destructuring:** Unpacks array items into named variables by position:
  ```ts
  const [data, total] = await this.prisma.$transaction([
    this.prisma.ticket.findMany(...),
    this.prisma.ticket.count({ where }),
  ]);
  ```
- **Object property shorthand:** When the key and variable name match, write it once:
  ```ts
  { username, passwordHash, role }
  // same as: { username: username, passwordHash: passwordHash, role: role }
  ```

---

## 12. Type Assertions (`as`, `as unknown as`, `as never`) & `!`

- **`as SomeType`:** Tells TypeScript to trust you on a type (e.g., `event.target as HTMLSelectElement` when reading a `<select>`'s `.value`).
- **`as unknown as PrismaService`:** Used in unit tests (`*.spec.ts`) to pass a minimal mocked object where the full `PrismaService` class is expected.
- **`as never`:** Escape hatch used in `auth.module.ts` for `expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as never` because `@nestjs/jwt`'s `ms` `StringValue` template literal type rejects plain `string`.
- **`!` (non-null assertion):** Tells TypeScript a value is definitely not `null`/`undefined`. Prefer `if (!x) return` or `?.` in production code.

---

## 13. Decorators (`@...`)

Metadata tags attached to classes, methods, or parameters so NestJS, `class-validator`, `class-transformer`, and Swagger know how to wire them at runtime:

- **Routing / DI:** `@Module(...)`, `@Injectable()`, `@Controller('tickets')`, `@Get(':id')`, `@Post()`, `@Patch(':id')`, `@Delete(':id')`, `@HttpCode(HttpStatus.NO_CONTENT)`
- **Guards / Params:** `@UseGuards(JwtAuthGuard, RolesGuard)`, `@Roles(Role.ADMIN)`, `@CurrentUser()`, `@Body()`, `@Query()`, `@Param('id', ParseIntPipe)`
- **Validation (`class-validator`):** `@IsString()`, `@IsNotEmpty()`, `@IsInt()`, `@Min(1)`, `@Max(100)`, `@IsEnum(...)`, `@IsOptional()`, `@ValidateIf((_, v) => v !== null)`, `@Matches(...)`
- **Transform (`class-transformer`):** `@Type(() => Number)` — converts URL query strings like `?page=2` into actual numbers before `@IsInt()` runs
- **Swagger (`@nestjs/swagger`):** `@ApiTags(...)`, `@ApiBearerAuth()`, `@ApiProperty(...)`, `@ApiPropertyOptional(...)`

---

## 14. Regex Literal (`/^[a-zA-Z0-9_]+$/`)

Used in `RegisterDto` and `RegisterView.vue` to validate usernames:

- `/` ... `/` — marks a JavaScript regular expression
- `^` and `$` — match the **entire** string from start to end
- `[a-zA-Z0-9_]` — allow only English letters, digits, or underscore
- `+` — require at least one character
