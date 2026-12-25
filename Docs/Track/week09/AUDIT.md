# Week 9 — Security Audit (HelpDesk Ticketing)

| Problem | Where | Attack | Fix / Status | Test |
| --- | --- | --- | --- | --- |
| SQL injection | `ticket_api/src/` | `' OR '1'='1` in `search` | Safe: all queries use Prisma ORM (`contains` with `mode: 'insensitive'`); no `$queryRawUnsafe` / `$executeRawUnsafe` found | `tickets-auth.e2e-spec.ts` (search filter) |
| Mass assignment (`role` / `authorId`) | `RegisterDto`, `CreateTicketDto`, `CreateCommentDto` | Sending `role: "ADMIN"` or forged `authorId` | Fixed: `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`; `role` forced to `CLIENT` on register; `authorId` taken from `@CurrentUser()` | `tickets-auth.e2e-spec.ts` (`register` returns `CLIENT`) |
| Broken access control (IDOR) | `TicketsService`, `CommentsService`, `UsersService` | Client B reading/cancelling Client A's ticket by changing `:id` | Fixed: `403` enforced on `findOne`, `update`, `findByTicket`, `create`, and `@Roles(Role.ADMIN)` on admin routes | `tickets-auth.e2e-spec.ts` (`403` ownership tests) |
| Data exposure (`passwordHash`) | `UsersService`, `AuthService`, `TicketsService`, `CommentsService` | Reading `passwordHash` from API responses | Fixed: `USER_SELECT` excludes `passwordHash` on every query | Static check + `auth.service.spec.ts` |
| XSS via `v-html` | `ticket_web/src/` | Submitting `<img src=x onerror=...>` in title/description/comment | Safe: no `v-html` used; Vue escapes `{{ }}` output by default | Static search for `v-html` |
| Secrets in repo | `ticket_api/src/auth/auth.module.ts`, `.env` | Reading hardcoded JWT secret | **Partial:** `.env` is ignored and `.env.example` committed; replace the `'dev-secret-change-in-production'` fallback before deployment | Pending (M5) |
| Security headers & rate limiting | `ticket_api/src/main.ts` | Missing `helmet` headers; brute-force logins | **Partial:** CORS is restricted to `CORS_ORIGIN` and `PrismaExceptionFilter` hides DB errors; `helmet` and `@nestjs/throttler` are not yet added | Pending (M5) |
