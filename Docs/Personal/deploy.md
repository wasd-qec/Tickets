# Free Hosting Setup (No Credit Card Required)

Use this free split stack (none require a credit card to sign up):

- **Frontend (`ticket_web/`):** **Vercel** or **Cloudflare Pages**
  - Connect GitHub
  - Set root directory to `ticket_web`
  - Set `VITE_API_URL` to your backend URL (e.g. `https://<your-api>.onrender.com/api`)
- **Backend (`ticket_api/`):** **Render** free Web Service
  - Connect GitHub
  - Set root directory to `ticket_api`
  - Build command: `npm ci && npx prisma generate && npm run build`
  - Start command: `npx prisma migrate deploy && node dist/main.js`
  - *Alternatives:* **Koyeb** or **Back4App Containers** (free tiers, no card)
- **Database (PostgreSQL):** **Neon** or **Supabase**
  - Free Postgres without a credit card
  - Does not expire after 30 days (unlike Render's free DB)

## Environment Variable Wiring

Copy the Postgres connection string from Neon/Supabase into Render's `DATABASE_URL`, set `JWT_SECRET`, and set `CORS_ORIGIN` to your Vercel/Cloudflare Pages URL.
