# Prisma & Backend Setup Q&A

## 1. What is Prisma in general?
Prisma is an ORM (Object-Relational Mapper) that sits between your NestJS backend and PostgreSQL. Instead of writing raw SQL strings (`SELECT * FROM ...`), you define your database tables in `ticket_api/prisma/schema.prisma` and call type-safe methods like `prisma.ticket.findMany()` in your NestJS services.

## 2. Why two Prisma packages + two validator packages?
In `ticket_api/package.json`:

- **Prisma**:
  - `@prisma/client` (regular dependency): the runtime client your NestJS app imports to query PostgreSQL.
  - `prisma` (`-D` devDependency): the CLI tool you run in the terminal (`npx prisma migrate dev`, `npx prisma generate`).
- **Validation**:
  - `class-validator`: checks incoming request bodies using DTO decorators (`@IsString()`, `@IsNotEmpty()`, `@IsEnum()`) and returns `400 Bad Request` when invalid.
  - `class-transformer`: turns plain JSON into DTO class instances and converts URL query strings (like `?categoryId=2`) into numbers (`@Type(() => Number)`).

## 3. Defining models in `schema.prisma` — is it just TS types? Is Prisma TS-only?
- **More than TS types**: Each `model` (`User`, `Category`, `Ticket`, `Comment`) defines an actual **PostgreSQL table** (columns, constraints, foreign keys). Prisma then auto-generates matching TypeScript types from those models.
- **Not TS-only**: Prisma works with both JavaScript and TypeScript (though TypeScript gives you full type checking on every query).

## 4. What is the seed script?
`ticket_api/prisma/seed.ts` populates an empty database with starter data (default `client`/`tech`/`admin` users, categories, sample tickets, and comments) when you run `npx prisma db seed`.

## 5. Why is there a first migration? Isn't `init` enough? Will there be a second?
- **`prisma init`** only creates the blank `prisma/` folder and `schema.prisma` file — it does **not** touch PostgreSQL.
- **First migration** (`npx prisma migrate dev --name init`) turns `schema.prisma` into SQL `CREATE TABLE` commands and actually creates the tables inside PostgreSQL.
- **Second migration**: Yes — whenever you edit `schema.prisma` later (e.g., adding a column or a new table), you run `npx prisma migrate dev --name <name>` again to generate a second migration that updates the database safely.

## 6. Is migration only for editing table structure, not normal row data?
Yes, exactly:
- **Migrations** are only for changing the **structure** of the database (creating tables, adding/renaming columns, changing relations or enums).
- **Normal usage** (adding, editing, or deleting tickets, users, categories, and comments) happens at runtime through `PrismaClient` in your NestJS services — no migrations needed.

## 7. Do I need to wait after `npx prisma init` before `prisma/` is created?
No. `npx prisma init` runs synchronously and finishes in a second or two, creating `prisma/` (with `schema.prisma`) before returning your terminal prompt.

## 8. Why does `Drift detected` happen when running `npx prisma migrate dev`?
It happens when PostgreSQL (e.g. running in Docker) already has tables and migration records (like `20261130101340_init` in `_prisma_migrations`), but your local `prisma/migrations/` folder is missing those migration files. Because the local history and database don't match, Prisma refuses to continue until you either restore `prisma/` from Git or reset the database.

## 9. Why do we need `prisma/migrations/` and what happens after `npx prisma migrate reset`?
- **Why `prisma/migrations/` is needed**: It stores the `.sql` version history of your database schema. PostgreSQL tracks applied migrations in `_prisma_migrations`, and committing `prisma/migrations/` to Git lets Docker, CI, or another machine recreate the exact same tables via `npx prisma migrate deploy`.
- **What `npx prisma migrate reset` does**: It drops all tables and data in the database (clearing the old `_prisma_migrations` history), reapplies every migration in `prisma/migrations/` in chronological order to reach the latest table version, and runs your seed script (`prisma/seed.ts`) if configured. (If `prisma/migrations/` is empty, the database stays empty until you run `npx prisma migrate dev --name init`.)
