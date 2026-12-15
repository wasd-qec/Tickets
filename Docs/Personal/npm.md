# Essential `npm` & `npx` Commands

> **PowerShell tip:** If `npm` or `npx` is blocked by execution policy (`npm.ps1 cannot be loaded`), run `npm.cmd` and `npx.cmd` instead.

## General

| Command | What it does |
|---|---|
| `npm install` | Installs dependencies from `package.json` (and updates `package-lock.json` if needed) |
| `npm install <pkg>` | Adds a runtime dependency |
| `npm install -D <pkg>` | Adds a dev-only dependency |
| `npm ci` | Clean install strictly from `package-lock.json` (used in CI or fresh checkouts) |

## Backend (`ticket_api/`)

Run inside `ticket_api/`:

| Command | Script / Purpose |
|---|---|
| `npm run start:dev` | Starts NestJS in watch mode (`nest start --watch`) |
| `npm run build` | Compiles TypeScript into `dist/` (`nest build`) |
| `npm run start:prod` | Runs the compiled production build (`node dist/main`) |
| `npm run lint` | Runs `oxlint --type-aware src/ test/` |
| `npm run format` | Formats `src/` and `test/` with Prettier |
| `npm test` | Runs Vitest unit tests once (`vitest run`) |
| `npm run test:watch` | Runs Vitest in watch mode |
| `npm run test:cov` | Runs unit tests with coverage report |
| `npm run test:e2e` | Runs end-to-end tests (`vitest.config.e2e.ts`) |

### Prisma (`ticket_api/`)

| Command | What it does |
|---|---|
| `npx prisma generate` | Generates `@prisma/client` from `prisma/schema.prisma` |
| `npx prisma migrate dev --name <name>` | Creates and applies a new migration in development |
| `npx prisma migrate deploy` | Applies existing migrations (CI / production) |
| `npx prisma db seed` | Runs `prisma/seed.ts` (configured via `"prisma.seed"` in `package.json`) |
| `npx prisma studio` | Opens browser GUI to inspect and edit database rows |

## Frontend (`ticket_web/`)

Run inside `ticket_web/`:

| Command | Script / Purpose |
|---|---|
| `npm run dev` | Starts Vite dev server with hot reload |
| `npm run build` | Runs `type-check` (`vue-tsc --build`) and `build-only` (`vite build`) in parallel |
| `npm run type-check` | Runs strict Vue/TypeScript type checking (`vue-tsc --build`) |
| `npm run build-only` | Builds production bundle without type-checking (`vite build`) |
| `npm run preview` | Serves the built `dist/` folder locally to test production output |
| `npm run test:unit` | Runs Vitest unit tests |
