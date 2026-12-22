# Password Hashing in `seed.ts` and `UsersService`

References: `ticket_api/prisma/seed.ts` (lines 7–25) and `ticket_api/src/users/users.service.ts` (lines 35–44).

## 1. What `bcrypt.hash('123', 10)` Does

```ts
const passwordHash = await bcrypt.hash('123', 10);
```

- **One-way hash:** `bcrypt.hash()` turns the plaintext password `'123'` into an irreversible hash string (for example `$2b$10$...`). You cannot reverse the hash back into `'123'`.
- **Automatic random salt:** Every call to `bcrypt.hash()` generates a random salt and embeds it inside the output string, so two users with the same password still produce different hashes if hashed separately.
- **What `10` means (salt rounds / cost factor):** `10` tells `bcrypt` to run $2^{10}$ (`1,024`) hashing iterations. That makes each hash fast enough for normal logins (tens of milliseconds) while making brute-force guessing expensive for attackers. Increasing `10` to `12` quadruples the work ($2^{12} = 4,096$ rounds); `10` is the standard default.

## 2. How `seed.ts` Hashes and Saves Seed Users

```ts
const passwordHash = await bcrypt.hash('123', 10);
const usersData = [
  { username: 'client', passwordHash, role: Role.CLIENT },
  { username: 'client2', passwordHash, role: Role.CLIENT },
  { username: 'tech', passwordHash, role: Role.TECHNICIAN },
  { username: 'tech2', passwordHash, role: Role.TECHNICIAN },
  { username: 'admin', passwordHash, role: Role.ADMIN },
];

for (const u of usersData) {
  const saved = await prisma.user.upsert({
    where: { username: u.username },
    update: { passwordHash: u.passwordHash },
    create: u,
  });
  users[u.username] = saved.id;
}
```

1. **Hash once up front:** `seed.ts` awaits `bcrypt.hash('123', 10)` once before building `usersData`.
2. **Object property shorthand:** Writing `{ username: 'client', passwordHash, role: Role.CLIENT }` is JavaScript shorthand for `passwordHash: passwordHash`, giving all 5 demo accounts the hashed `'123'` string.
3. **`prisma.user.upsert(...)` handles both fresh and existing databases:**
   - If the `username` does **not** exist yet, `create: u` inserts the user with the bcrypt `passwordHash`.
   - If the `username` **already** exists (for example, seeded earlier during M2 with plaintext `'123'`), `update: { passwordHash: u.passwordHash }` overwrites the old plaintext password with the bcrypt hash without failing on the unique `username` constraint or changing user IDs.

## 3. Hashing on User Creation and Checking on Login

- **Creating users (`UsersService.create()`):** Calls `await bcrypt.hash(dto.password, 10)` so any user created via `POST /api/users` (or later `POST /api/auth/register`) never stores a plaintext password, and `select: USER_SELECT` ensures `passwordHash` is never returned in API responses.
- **Verifying on login (Phase 6.2):** Login fetches the user record including `passwordHash` and calls `await bcrypt.compare(password, user.passwordHash)`. `bcrypt.compare` extracts the salt and cost factor (`10`) from the stored hash string, hashes the incoming password the same way, and returns `true` if they match.
