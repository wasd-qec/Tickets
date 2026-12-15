# Week 5 — Teacher's Expected Answers (Explain it)

1. **You refresh the browser on `/events/2` and the page loads. Which program answered that request in development, and what must the production server do so it still works after deployment?**
   In development, the Vite dev server answered the request by serving `index.html` as a fallback so Vue Router could read `/events/2` on the client. In production, the web server (e.g., Nginx) must be configured with an SPA fallback (such as `try_files $uri $uri/ /index.html;`) so unknown paths return `index.html` instead of a `404 Not Found`.

2. **The guard stops students from opening `/events/new`. Can a student still create an event? How, and what must stop them?**
   Yes — a Vue Router guard only runs in the user's browser, so a student can bypass the UI completely and send a direct `POST /events` request using `curl`, Postman, or browser DevTools. The backend API must authenticate the request and enforce role-based authorization on the server, returning `403 Forbidden` for students.

3. **`EventDetailPage` loads its event in a `watch` on the `id` with `immediate: true`, not in `onMounted`. What bug would `onMounted` alone cause?**
   When navigating from one event detail URL to another (for example `/events/1` to `/events/2`), Vue Router reuses the same `EventDetailPage` component instance instead of destroying and remounting it. With `onMounted` alone, the hook would not run again, leaving event 1's stale data on screen even though the URL shows `/events/2`.

4. **Why does `EventsPage` use `storeToRefs(store)` instead of `const { events } = store`?**
   A Pinia store is a reactive object, so plain destructuring (`const { events } = store`) extracts the raw value and breaks reactivity, meaning the component stops updating when the store changes. `storeToRefs(store)` wraps each state property and getter in a Vue `ref` that stays reactively linked to the store (while actions can still be destructured directly).

5. **Booking makes two requests: `POST` the booking, then `PATCH` the seat count. What happens to the data if the second one fails? How could the server avoid this?**
   If the `POST` succeeds and the `PATCH` fails (due to a network drop, crash, or timeout), the booking exists in the database while the event's `booked` count stays too low, leaving inconsistent data and allowing overbooking. The server avoids this by exposing a single `POST /bookings` endpoint that inserts the booking and updates the seat count inside one atomic database transaction so either both succeed or both roll back.
