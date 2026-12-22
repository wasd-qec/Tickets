# `TicketsService.create()` Explained

Reference: `ticket_api/src/tickets/tickets.service.ts` (lines 64–95).

## 1. Checking if `category` and `author` exist (`Promise.all` + `where` + `select`)

```ts
const [category, author] = await Promise.all([
  this.prisma.category.findUnique({
    where: { id: dto.categoryId },
    select: { id: true },
  }),
  this.prisma.user.findUnique({
    where: { id: dto.authorId },
    select: { id: true },
  }),
]);
```

- **`where: { id: dto.categoryId }`:** This does **not** assign a value to `id`. It filters the `Category` table for the row whose `id` equals `dto.categoryId`.
- **`select: { id: true }`:** Tells Prisma to return only the `id` column instead of the entire row (such as `description` or `passwordHash`). Since we only need to know whether the record exists, selecting just `id` is faster and avoids loading unnecessary data.
- **`Promise.all([...])`:** Runs both database lookups in parallel instead of waiting for one to finish before starting the other.

If either lookup returns `null`, `NotFoundException` (`404 Not Found`) is thrown with a clear message before attempting to insert the ticket.

## 2. Creating the ticket (`ticket.create` + no `await`)

```ts
return this.prisma.ticket.create({
  data: {
    title: dto.title.trim(),
    ...(dto.description !== undefined
      ? { description: dto.description }
      : {}),
    ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
    categoryId: dto.categoryId,
    authorId: dto.authorId,
  },
  include: TICKET_INCLUDE,
});
```

- **Why no `await`:** `this.prisma.ticket.create(...)` returns a Promise. Because it is the last statement in `create()`, returning that Promise directly lets NestJS await it for you.

## 3. Conditional properties with the spread operator (`...`)

```ts
...(dto.priority !== undefined ? { priority: dto.priority } : {}),
```

- **`...` (spread operator):** Copies the properties of an object into the surrounding `data` object.
- **Line 89 (`priority`):** If the caller sent `priority` (`dto.priority !== undefined`), it spreads `{ priority: dto.priority }` into `data`. If `priority` was omitted (`undefined`), it spreads `{}` (nothing), so Prisma falls back to the schema's `@default(MEDIUM)`.
- **Line 86 (`description`):** Works the same way — only includes `description` in `data` when it was provided.

## 4. `include: TICKET_INCLUDE` (line 93)

`include: TICKET_INCLUDE` tells Prisma to return the newly created ticket along with its related `category`, `author`, and `assignedTo` objects (using `USER_SELECT` so `passwordHash` is never exposed).
