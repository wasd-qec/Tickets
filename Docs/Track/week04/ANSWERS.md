# Week 4 — Teacher's Expected Answers (Explain it)

1. **In `EventList`, what goes wrong if you use array index as `:key` and the list gets filtered while a card has local state (e.g. an open details panel)?**
   Vue matches DOM nodes and component instances by `:key`, so using the array index ties each instance to its slot position rather than to the event item. When filtering removes an earlier item, the remaining items shift into lower indices and inherit the old local state (so the open details panel jumps onto the wrong event card). Using a stable unique ID like `event.id` keeps local state attached to the right item.

2. **Why is `visible` a `computed` and not a function called from the template? What is the difference when you type in the search box?**
   A `computed` caches its result and only recalculates when one of its reactive dependencies (`events` or the search query) changes, whereas a plain method runs on every single component re-render regardless of what changed. When you type in the search box, `visible` recomputes once per keystroke; if an unrelated piece of state changes (like toggling a modal or booking count elsewhere), `computed` returns the cached list without re-filtering the array.

3. **`EventCard` emits `book` instead of changing `event.booked`. Give two reasons.**
   First, Vue enforces one-way data flow: props belong to the parent, and mutating them in a child causes unpredictable state and Vue runtime warnings. Second, keeping mutations in the parent keeps `EventCard` reusable and gives the parent a single place to update related state (such as adding to `myBookings`, checking capacity, or calling an API).

4. **You write `const { booked } = reactive(event); booked++;`. The page does not change. Why?**
   Destructuring a primitive property like `booked` out of a `reactive()` object copies its plain number value into a regular local variable, breaking the Proxy link. Incrementing `booked++` only changes that disconnected local number, so Vue's reactivity system never sees a write on the reactive object and does not re-render.

5. **Where does `myBookings` live, and why not in `EventCard` or `EventList`?**
   `myBookings` lives in the common ancestor (e.g., `App.vue` or a shared store) above both the event list and any booking summary/header/profile view. It cannot live in `EventCard` because each card only knows about one event and loses state if unmounted, and it shouldn't live inside `EventList` if sibling components (like a "My Bookings" tab or badge count) also need to read or update it.
