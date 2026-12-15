# Week 6 — Teacher's Expected Answers (Explain it)

1. **`DELETE /events/2` returns `204` and the second call returns `404`. Is `DELETE` still idempotent? Explain with what idempotent means.**
   Yes, `DELETE` is still idempotent. Idempotency refers to the resulting server state, not the HTTP status code: whether you send `DELETE /events/2` once or five times, the end state of the database is identical (event 2 no longer exists).

2. **The Vue app on port 5173 calls the API on port 3000. Which program blocks the response when CORS is not configured, and why can `curl` read it anyway?**
   The user's web browser blocks the JavaScript app from reading the response because the origins (`localhost:5173` vs `localhost:3000`) differ and the API did not send `Access-Control-Allow-Origin`. `curl` is a command-line HTTP client, not a browser, so it does not enforce the browser's Same-Origin Policy or CORS rules and prints the response body directly.

3. **`EventsController` never writes `new EventsService()`. Who creates the service, when, and how many are created?**
   NestJS's Dependency Injection (DI) container creates `EventsService` automatically when the application bootstraps `EventsModule` and injects it into `EventsController`'s constructor. By default NestJS providers are singletons, so only one shared instance is created per module/application lifecycle.

4. **A client sends `{ "title": "Pitch Night", ..., "booked": 50 }`. Which line of code refuses it, and what would happen to `booked` without it?**
   The global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })` registered in `main.ts` refuses the request with `400 Bad Request` because `booked` is not declared on `CreateEventDto`. Without `whitelist`/`forbidNonWhitelisted`, `booked: 50` would be passed through into the service/database (mass assignment), letting a client forge a pre-filled seat count on creation.

5. **Why is the "not enough seats" rule in `BookingsService` and not in `BookingsController` or only in the Vue form?**
   Putting the rule only in the Vue form is unsafe because any client can call the API directly with `curl` or DevTools. Putting it in `BookingsService` instead of `BookingsController` keeps business logic decoupled from HTTP transport so it is reusable (e.g., from other services, jobs, or CLI scripts) and easy to unit-test without spinning up HTTP controllers.
