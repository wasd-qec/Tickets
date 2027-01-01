# Docker & GitHub Actions CI

Back to [Handbook Index](../README.md) · Next: [Commands Cheat Sheet](./commands.md) · Related: [Prisma & DB](../backend/prisma-and-db.md) · [Frontend API & Views](../frontend/api-and-views.md)

---

## 1. `.dockerignore` (`ticket_api/` & `ticket_web/`)

Both apps ignore `node_modules`, `dist`, `.env`, `.env.*` (keeping `.env.example`), `.git`, and `*.log`.
- **Why:** Prevents copying huge local `node_modules` into the build context, avoids overwriting Linux native binaries (like `bcrypt`) with Windows ones, and guarantees secrets in `.env` are never baked into a Docker image.

---

## 2. `ticket_api/Dockerfile` (Multi-Stage)

- **`builder` stage (`node:22-alpine`):** Copies `package*.json` and `prisma/`, runs `npm ci` and `npx prisma generate`, then copies source and runs `npm run build` (compiling TypeScript into `dist/`).
- **`runner` stage (`node:22-alpine`, `NODE_ENV=production`):** Copies `package*.json`, `node_modules`, `dist/`, and `prisma/` from `builder`.
- **Startup command:**
  ```dockerfile
  CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
  ```
  Applies any pending SQL migrations in `prisma/migrations/` before starting the compiled NestJS server on port `3000`.

---

## 3. `ticket_web/Dockerfile` & `ticket_web/nginx.conf`

- **`builder` stage:**
  - Accepts `ARG VITE_API_URL=/api` and sets `ENV VITE_API_URL=$VITE_API_URL` **before** `npm run build`.
  - *Why at build time?* Vite bakes `import.meta.env.VITE_*` directly into static JS files during the build — setting it only when the container starts is too late.
- **`runner` stage (`nginx:alpine`):** Copies `nginx.conf` and the built `dist/` folder into `/usr/share/nginx/html`, serving on port `80`.
- **Why `nginx.conf` matters:**
  - `try_files $uri $uri/ /index.html;` — **SPA fallback** so refreshing `/tickets/1` or `/queue` returns `index.html` instead of Nginx `404`.
  - `location /api/ { proxy_pass http://api:3000/api/; ... }` — forwards API requests over Docker's internal network using the service name `api`, so the browser only talks to one origin (no CORS issues in Docker).

---

## 4. `docker-compose.yml` (Full Stack)

Runs all 3 services together (`postgres`, `api`, `web`):

- **`postgres` (`postgres:16-alpine`):** Exposes `5432:5432`, mounts named volume `pgdata:/var/lib/postgresql/data` so database rows survive container restarts/rebuilds, and defines a `pg_isready` **healthcheck**.
- **`api`:** Uses `depends_on: postgres: condition: service_healthy` so NestJS waits until PostgreSQL actually accepts connections before running `prisma migrate deploy`.
  - *Why `postgres:5432` instead of `localhost:5432`?* Inside a container, `localhost` means the `api` container itself, not the database container. Docker DNS resolves the service name `postgres` to the database container's IP.
  - Uses `${VAR:-default}` syntax so production can override `JWT_SECRET`, `CORS_ORIGIN`, and `JWT_EXPIRES_IN` via environment variables.
- **`web`:** Builds `./ticket_web` with `VITE_API_URL: ${VITE_API_URL:-/api}` and maps host port `5173` to Nginx port `80` (`http://localhost:5173`).

---

## 5. GitHub Actions (`.github/workflows/ci.yml`)

Runs automatically on **GitHub's cloud Ubuntu runners** on every `push` or `pull_request` to `main` (it never blocks your `git push` — it attaches a green ✓ or red ✗ status check to the commit).

Two jobs run in parallel:
1. **`api` job (`working-directory: ticket_api`):**
   - Starts a temporary `postgres:16-alpine` service container with a healthcheck.
   - Uses `node-version: 24` (matching local Node/npm so `npm ci` lockfile checks stay in sync).
   - Runs `npm ci` → `npx prisma generate` → `npx prisma migrate deploy` → `npx prisma db seed` → `npm run lint` → `npm test` → `npm run test:e2e` → `npm run build`.
2. **`web` job (`working-directory: ticket_web`):**
   - Uses `node-version: 24`.
   - Runs `npm ci` → `npm run build` (`vue-tsc --build` + `vite build`).

### Step-by-Step: `git push` → Live
1. `git push origin main` sends the commit to GitHub.
2. GitHub Actions runs both CI jobs in parallel (fresh runner + temporary Postgres).
3. Once green, pull on the server (`git pull`) and rebuild/restart (`docker compose up -d --build`).
4. `api` runs pending migrations and starts NestJS; `web` serves the rebuilt Vue app via Nginx.
