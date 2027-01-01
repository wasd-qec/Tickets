# Commands Cheat Sheet

Back to [Handbook Index](../README.md) · Prev: [Docker & CI](./docker-and-ci.md) · Related: [Prisma & DB](../backend/prisma-and-db.md) · [Unit & E2E Testing](../testing/unit-and-e2e.md)

> **Windows PowerShell tip:** If `.ps1` execution policy blocks `npm` or `npx`, use **`npm.cmd`** and **`npx.cmd`**.

---

## 1. General `npm`

| Command | What it does |
| --- | --- |
| `npm install` | Installs dependencies from `package.json` (updates lockfile if needed) |
| `npm install <pkg>` | Adds a runtime dependency |
| `npm install -D <pkg>` | Adds a dev-only dependency |
| `npm ci` | Clean install strictly from `package-lock.json` (used in Docker & CI) |
| `npm install --package-lock-only` | Regenerates `package-lock.json` without touching `node_modules` |

---

## 2. Backend (`ticket_api/`)

| Command | Script / What it does |
| --- | --- |
| `npm run start:dev` | Starts NestJS on `:3000` in watch mode (`nest start --watch`) |
| `npm run build` | Compiles TypeScript into `dist/` (`nest build`) |
| `npm run start:prod` | Runs compiled app (`node dist/main`) |
| `npm run lint` | Runs `oxlint --type-aware src/ test/` |
| `npm run format` | Formats `src/` and `test/` with Prettier |
| `npm test` | Runs Vitest unit tests once (`vitest run`) |
| `npm run test:watch` | Runs Vitest unit tests in watch mode |
| `npm run test:cov` | Runs unit tests with coverage report |
| `npm run test:e2e` | Runs Supertest e2e tests (requires PostgreSQL running) |

---

## 3. Prisma (`ticket_api/`, with Postgres running)

| Command | What it does |
| --- | --- |
| `npx prisma init` | Creates blank `prisma/` folder & `schema.prisma` (once at setup; does not touch DB) |
| `npx prisma generate` | Regenerates `@prisma/client` types (does not touch DB) |
| `npx prisma migrate dev --name <name>` | Creates `.sql` migration, applies to dev DB, and runs `generate` |
| `npx prisma migrate deploy` | Applies pending migrations without prompting (Docker / CI / prod) |
| `npx prisma migrate reset` | Drops all tables/data, reapplies migrations, and runs seed (dev only) |
| `npx prisma migrate status` | Checks if local migrations match the database |
| `npx prisma db seed` | Runs `prisma/seed.ts` (via `migrations.seed` in `prisma.config.ts`) |
| `npx prisma studio` | Opens browser GUI to inspect/edit database rows |

---

## 4. Frontend (`ticket_web/`)

| Command | Script / What it does |
| --- | --- |
| `npm run dev` | Starts Vite dev server on `:5173` with hot reload |
| `npm run build` | Runs `type-check` (`vue-tsc --build`) and `build-only` (`vite build`) in parallel |
| `npm run type-check` | Strict Vue + TypeScript type check only (`vue-tsc --build`) |
| `npm run build-only` | Builds production bundle without type-checking (`vite build`) |
| `npm run preview` | Serves `dist/` locally to preview production build |
| `npm run test:unit` | Runs Vitest unit tests |

---

## 5. Docker & Docker Compose (project root)

| Command | What it does |
| --- | --- |
| `docker compose up -d postgres` | Starts only PostgreSQL 16 in the background (for local dev / e2e tests) |
| `docker compose up --build` | Builds and starts `postgres`, `api`, and `web` in foreground |
| `docker compose up -d --build` | Same, running in the background |
| `docker compose exec api npx prisma db seed` | Seeds the database inside the running `api` container |
| `docker compose logs -f api` | Streams live logs from the `api` container |
| `docker compose ps` | Lists status/health of compose containers |
| `docker compose down` | Stops and removes containers (keeps `pgdata` volume) |

---

## 6. Git & Milestone Tagging

```bash
git status
git add .
git commit -m "message"
git push origin main

# Create and push an annotated milestone tag
git tag -a m5 -m "M5 Deployed"
git push origin m5

# Quick commit history
git log --oneline -n 10
```
