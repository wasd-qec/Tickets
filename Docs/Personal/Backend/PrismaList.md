# Prisma Commands Cheat Sheet

Run all commands inside `ticket_api/` (with PostgreSQL running in Docker).

| Command | What it does | When to use |
|---|---|---|
| `npx prisma init` | Creates the `prisma/` folder, `prisma/schema.prisma`, and `.env` placeholder. Does **not** touch PostgreSQL. | Only once at project setup. |
| `npx prisma generate` | Reads `schema.prisma` and regenerates TypeScript types and `PrismaClient` in `node_modules`. | After pulling changes or editing `schema.prisma` without migrating yet. |
| `npx prisma migrate dev --name <name>` | Creates a `.sql` migration file in `prisma/migrations/`, applies it to your dev PostgreSQL database, and runs `prisma generate`. | Every time you add/edit/remove models, columns, or relations in `schema.prisma`. |
| `npx prisma migrate reset` | Drops all tables and data in the dev database, reapplies every migration in `prisma/migrations/` in order, and runs `prisma/seed.ts`. | When dev data is messy or `Drift detected` blocks `migrate dev`. |
| `npx prisma migrate deploy` | Applies pending migrations from `prisma/migrations/` without creating new ones or resetting data. | In Docker, CI, or production deployments. |
| `npx prisma db seed` | Runs `prisma/seed.ts` (configured in `package.json`) to insert starter users, categories, tickets, and comments. | After `migrate dev` on an empty database, or to re-run `upsert`s. |
| `npx prisma migrate status` | Checks whether all local migrations in `prisma/migrations/` match what is applied in PostgreSQL. | To debug migration/drift issues. |
| `npx prisma studio` | Opens a visual web UI in your browser to view, add, edit, or delete rows in PostgreSQL. | Whenever you want to inspect database tables directly. |
