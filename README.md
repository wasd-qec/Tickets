# HelpDesk — IT Support & Ticketing System

A full-stack IT support ticketing portal where clients submit and track requests, technicians claim and resolve issues, and admins manage queues, categories, and user roles.

## Screenshots

Wireframes for the main views (`Categories`, `TicketDetails`, `TicketList`, `TicketQueue`, `Users`) are stored in [Docs/M1/wireframes/](Docs/M1/wireframes/).

## Architecture

`web (Vue 3 + TypeScript + Nginx)` → `api (NestJS + Prisma)` → `PostgreSQL 16`

- `ticket_web/` — Vue 3 + Vite + TypeScript SPA with Vue Router, Pinia, and Nginx production config (`Dockerfile`, `nginx.conf`)
- `ticket_api/` — NestJS REST API with Prisma ORM, JWT auth, role/ownership guards, Swagger (`/api/docs`), Vitest unit & Supertest e2e tests (`Dockerfile`)
- `Docs/` — Milestone docs (`M1/`–`M5/`), lab reports (`Track/`), and planning notes
- `docker-compose.yml` — Runs `postgres`, `api`, and `web` together
- `.github/workflows/ci.yml` — GitHub Actions CI running lint, tests, and builds

## Run it locally

### With Docker Compose (full stack)

1. `cp ticket_api/.env.example ticket_api/.env` (replace `JWT_SECRET` with a strong random secret)
2. `docker compose up --build`
3. Seed sample accounts and tickets (first run):
   ```bash
   docker compose exec api npx prisma db seed
   ```
4. Open `http://localhost:5173` (Swagger UI at `http://localhost:3000/api/docs`)

### Development mode (hot reload)

1. Start PostgreSQL: `docker compose up -d postgres`
2. Backend: `cd ticket_api && npm ci && npx prisma generate && npx prisma migrate deploy && npx prisma db seed && npm run start:dev`
3. Frontend: `cd ticket_web && npm ci && npm run dev`

*(On Windows PowerShell, use `npm.cmd` and `npx.cmd` if script execution policy blocks `.ps1` scripts.)*

## Environment variables

| Name | Purpose | Example |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string for Prisma | `postgresql://helpdesk:password123@localhost:5432/helpdesk_db?schema=public` |
| `PORT` | Port the NestJS API listens on | `3000` |
| `CORS_ORIGIN` | Allowed frontend origin for CORS | `http://localhost:5173` |
| `JWT_SECRET` | Secret key used to sign and verify JWTs | `replace-with-a-long-random-secret` |
| `JWT_EXPIRES_IN` | JWT expiration duration | `1d` |
| `VITE_API_URL` | Base API URL compiled into `ticket_web` | `/api` (Docker) or `http://localhost:3000/api` (dev) |

## Test accounts

Seeded by `ticket_api/prisma/seed.ts` (passwords hashed with `bcrypt`):

| Role | Username | Password |
|---|---|---|
| `CLIENT` | `client`, `client2` | `123` |
| `TECHNICIAN` | `tech`, `tech2` | `123` |
| `ADMIN` | `admin` | `123` |

## API documentation

Swagger UI is served at `http://localhost:3000/api/docs` when `ticket_api` is running. Call `POST /api/auth/login` to obtain an `accessToken`, click **Authorize**, and paste it to test protected endpoints.

## Tests

```bash
# Backend unit tests (mocked PrismaService)
cd ticket_api
npm test

# Backend e2e tests (requires PostgreSQL running)
docker compose up -d postgres
cd ticket_api
npm run test:e2e

# Backend lint & build
cd ticket_api
npm run lint
npm run build

# Frontend type-check & build
cd ticket_web
npm run build
```
