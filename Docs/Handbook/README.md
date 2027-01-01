# HelpDesk Ticketing — Project Recreation Handbook

A complete, interlinked reference guide covering **what** every file/import/command does, **why** the project is structured this way, and **how** to rebuild the entire full-stack app from scratch.

---

## Quick Navigation

| Area | Guide | What it covers |
| --- | --- | --- |
| **Syntax** | [ts-js-patterns.md](./syntax/ts-js-patterns.md) | `...`, `??`, `?.`, `?`, `as const`, `import type`, `.js` ESM imports, generics, utility types, `Promise.all`, decorators, regex |
| **Backend** | [architecture.md](./backend/architecture.md) | Module / Controller / Service / DTO / Guard / Filter roles and full HTTP request flow |
| **Backend** | [modules-and-dtos.md](./backend/modules-and-dtos.md) | Every module, exact DTOs per entity, and why each `class-validator` / Swagger decorator exists |
| **Backend** | [auth-and-guards.md](./backend/auth-and-guards.md) | `bcrypt`, JWT, `JwtAuthGuard`, `RolesGuard`, `@CurrentUser()`, ownership checks, `401` vs `403` |
| **Backend** | [prisma-and-db.md](./backend/prisma-and-db.md) | Schema, 1-N relations, `onDelete: Cascade`, indexes, `USER_SELECT`, `$transaction`, `prisma.config.ts` |
| **Frontend** | [architecture.md](./frontend/architecture.md) | `Data/`, `services/`, `stores/`, `router/`, `components/`, `views/`, `@/` alias, bootstrap order |
| **Frontend** | [vue-imports-why.md](./frontend/vue-imports-why.md) | Why `ref` vs `computed` vs `watch` vs Pinia, `useRoute` vs `useRouter`, `RouteMeta` merging |
| **Frontend** | [api-and-views.md](./frontend/api-and-views.md) | Bearer token injection, `URLSearchParams`, error/`204` handling, key view flows |
| **Testing** | [unit-and-e2e.md](./testing/unit-and-e2e.md) | Vitest unit tests (mocked `PrismaService`) vs Supertest e2e tests (real HTTP + PostgreSQL) |
| **Ops** | [docker-and-ci.md](./ops/docker-and-ci.md) | Multi-stage Dockerfiles, `nginx.conf`, `docker-compose.yml` volumes/healthchecks, GitHub Actions `ci.yml` |
| **Ops** | [commands.md](./ops/commands.md) | Unified `npm`/`npx`, Prisma, Docker, and Git command cheat sheet |

---

## Repository Map

```text
Ticketing/
├── ticket_api/              # NestJS 12 REST API + Prisma 6 + PostgreSQL 16 + Swagger + Vitest
│   ├── prisma/              # schema.prisma, migrations/, seed.ts
│   ├── prisma.config.ts     # Prisma config (schema path, migrations path, seed command)
│   ├── src/                 # main.ts, app.module.ts, auth/, users/, categories/, tickets/, comments/, prisma/, common/
│   ├── test/                # test-app.ts, app.e2e-spec.ts, tickets-auth.e2e-spec.ts
│   ├── Dockerfile           # Multi-stage Node 22 build + migrate deploy + start
│   └── .env.example         # Placeholder env vars (never commit .env)
├── ticket_web/              # Vue 3 + Vite + TypeScript SPA + Pinia + Vue Router
│   ├── src/                 # Data/, services/, stores/, router/, components/, composables/, utils/, views/, assets/
│   ├── nginx.conf           # Serves dist/ with SPA fallback and proxies /api/ to api:3000
│   └── Dockerfile           # Multi-stage Node 22 build -> nginx:alpine
├── docker-compose.yml       # Runs postgres, api, and web together
├── .github/workflows/ci.yml # CI pipeline (Node 24 + Postgres 16 service)
├── README.md                # Project overview & local run guide (Appendix B)
└── Docs/
    ├── Handbook/            # This handbook
    ├── Personal/            # Notes, game plans, lab handouts
    ├── M1/ .. M5/           # Milestone checklists & design explanations
    ├── Track/               # Weekly lab project reports & security audit
    └── Legacy/              # Earlier proposal / milestone drafts
```

---

## Recreate From Scratch Blueprint

Follow these 8 steps in order to rebuild the app cleanly:

1. **PostgreSQL in Docker:** Create `docker-compose.yml` with `postgres:16-alpine`, healthcheck, and `pgdata` volume. Start with `docker compose up -d postgres`. See [docker-and-ci.md](./ops/docker-and-ci.md) and [commands.md](./ops/commands.md).
2. **Prisma schema, migration & seed:** Install `@prisma/client@^6`, `prisma@^6`, `tsx`, `dotenv`, `bcrypt`. Define `Role`, `TicketStatus`, `TicketPriority`, `User`, `Category`, `Ticket`, and `Comment` in `prisma/schema.prisma`, configure `prisma.config.ts` (including `seed`), run `npx prisma migrate dev --name init`, and seed via `prisma/seed.ts`. See [prisma-and-db.md](./backend/prisma-and-db.md).
3. **NestJS core bootstrap:** Set global prefix `/api`, CORS (`CORS_ORIGIN`), global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), global `PrismaExceptionFilter`, global `PrismaModule`, and shared `USER_SELECT`. See [architecture.md](./backend/architecture.md).
4. **Resource modules (`categories`, `users`, `tickets`, `comments`):** One folder per entity with `*.module.ts`, `*.controller.ts`, `*.service.ts`, and `dto/*.dto.ts`. Use `ParseIntPipe` on `:id`, `@HttpCode(HttpStatus.NO_CONTENT)` on `@Delete`, and `$transaction` for multi-write ticket updates. See [modules-and-dtos.md](./backend/modules-and-dtos.md).
5. **Authentication, roles & ownership:** Build `AuthModule` (`register`, `login`, `me`, `JwtAuthGuard`, `RolesGuard`, `@Roles()`, `@CurrentUser()`), mark it `@Global()`, and enforce role/ownership rules in controllers and services. See [auth-and-guards.md](./backend/auth-and-guards.md).
6. **Vue 3 frontend:** Set up `Data/` types, `services/api.ts` (Bearer token + JSON error parsing + `URLSearchParams`), Pinia `useAuthStore` (`initAuth()` before mounting router in `main.ts`), Vue Router with typed `RouteMeta` guards, shared components (`AppLayout`, `ConfirmModal`, badges, `useToast`), and views (`Landing`, `Login`, `Register`, `MyTickets`, `NewTicket`, `TicketQueue`, `ClaimedTickets`, `TicketDetail`, `Categories`, `Users`). See [frontend/architecture.md](./frontend/architecture.md), [vue-imports-why.md](./frontend/vue-imports-why.md), and [api-and-views.md](./frontend/api-and-views.md).
7. **Swagger & automated tests:** Mount `@nestjs/swagger` at `/api/docs` with `.addBearerAuth()`. Add Vitest unit tests (`src/**/*.spec.ts` with mocked `PrismaService`) and Supertest e2e tests (`test/*.e2e-spec.ts` via `test/test-app.ts`). See [modules-and-dtos.md](./backend/modules-and-dtos.md) and [unit-and-e2e.md](./testing/unit-and-e2e.md).
8. **Containerization & CI:** Add `.dockerignore`, `ticket_api/Dockerfile`, `ticket_web/nginx.conf`, `ticket_web/Dockerfile`, full `docker-compose.yml` (`postgres`, `api`, `web`), and `.github/workflows/ci.yml`. See [docker-and-ci.md](./ops/docker-and-ci.md).
