# Week 10 — Project Report (Testing — M4)

## What Was Asked (W10 Practice Handout — Part D)

1. Unit tests for each service that holds business rules, with a mocked `PrismaService`.
2. E2E tests for main routes: success case, `401`, `403`, and `400` or `409`.
3. Vue component test for the most important page (optional/planned).
4. Document `npm test` and `npm run test:e2e`.

## What We Built (HelpDesk Ticketing)

- **Unit tests (`ticket_api/src/**/*.spec.ts`):**
  - `src/auth/auth.service.spec.ts` (register hashing, forced `CLIENT`, login `200`/`401`, `me` `200`/`404`)
  - `src/tickets/tickets.service.spec.ts` (client scoping, search filter, `limit` cap, ownership `403`, transactional system comment + `closedAt`)
  - `src/comments/comments.service.spec.ts` (comment lock on `CLOSED`/`CANCELLED`, ownership `403`, block deleting `isSystem: true`)
  - `src/categories/categories.service.spec.ts` (block deleting referenced category with `409`)
  - `src/users/users.service.spec.ts` (block self-deletion with `400`)
  - `src/prisma/prisma.service.spec.ts` (`$connect` / `$disconnect` spies)
- **E2E tests (`ticket_api/test/*.e2e-spec.ts`):**
  - `test/test-app.ts` mirroring `main.ts` (`api` prefix, `ValidationPipe`, `PrismaExceptionFilter`)
  - `test/app.e2e-spec.ts` (`GET /api`)
  - `test/tickets-auth.e2e-spec.ts` (auth `201`/`200`/`400`/`401`/`409`, role/ownership `403`, search/filter/pagination `limit=10`, comment lock & system-comment delete `400`)
- **Commands:** Documented in `Docs/Personal/npm.md`.
