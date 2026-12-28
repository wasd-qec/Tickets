# Linux Laptop Server Setup (Docker Compose)

1. **Install Docker & Compose:**
   ```bash
   curl -fsSL https://get.docker.com | sh
   sudo usermod -aG docker $USER
   ```
   *(Log out and back in so the group takes effect.)*

2. **Clone the repo & add secrets:**
   ```bash
   git clone https://github.com/wasd-qec/Tickets.git
   cd Tickets
   ```
   Create your `.env` file with a strong `JWT_SECRET` and Postgres password (never commit `.env`).

3. **Add `Dockerfile`s and update `docker-compose.yml`:**
   - `ticket_api/Dockerfile` (builds NestJS, runs `npx prisma migrate deploy && node dist/main.js`)
   - `ticket_web/Dockerfile` + Nginx config (builds Vue `dist/`, serves it, proxies `/api` to `http://api:3000`)
   - Update `docker-compose.yml` to run `postgres`, `api`, and `web` together.

4. **Start everything:**
   ```bash
   docker compose up -d --build
   ```

5. **Expose it over HTTPS (optional, free, no port forwarding):**
   Use **Cloudflare Tunnel (`cloudflared`)** (gives a free `https://` URL pointing to your laptop's `web` container) or **Tailscale Funnel**.
