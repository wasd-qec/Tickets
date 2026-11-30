# API Contract (M2)

Base path: `/api`

Note: The "Who can call" column documents target roles; authentication (`401`) and role/ownership guards (`403`) are enforced in M3.

## Endpoints

| Method | Path | Who can call | Request body | Success | Errors |
|---|---|---|---|---|---|
| GET | /api/categories | logged in (M3) | - | 200 Category[] | 401 |
| GET | /api/categories/:id | logged in (M3) | - | 200 Category | 400, 404 |
| POST | /api/categories | admin | { name, description? } | 201 Category | 400, 409 |
| PATCH | /api/categories/:id | admin | { name?, description? } | 200 Category | 400, 404, 409 |
| DELETE | /api/categories/:id | admin | - | 204 | 400, 404, 409 |
| GET | /api/users | admin | - | 200 User[] | 401, 403 |
| GET | /api/users/:id | admin | - | 200 User | 400, 404 |
| POST | /api/users | admin | { username, password, role? } | 201 User | 400, 409 |
| PATCH | /api/users/:id | admin | { username?, role? } | 200 User | 400, 404, 409 |
| DELETE | /api/users/:id | admin | - | 204 | 400, 404 |
| GET | /api/tickets | owner (client), staff (all) | - (query: status?, priority?, categoryId?, authorId?, assignedToId?, search?, page?, limit?) | 200 Ticket[] | 400 |
| GET | /api/tickets/:id | owner, staff | - | 200 Ticket | 400, 404 |
| POST | /api/tickets | client / logged in | { title, description?, priority?, categoryId, authorId } | 201 Ticket | 400, 404 |
| PATCH | /api/tickets/:id | assigned tech, admin | { title?, description?, priority?, categoryId?, status?, assignedToId? } | 200 Ticket | 400, 404 |
| DELETE | /api/tickets/:id | admin | - | 204 | 400, 404 |
| GET | /api/comments?ticketId=:id | owner, staff | - | 200 Comment[] | 400, 404 |
| POST | /api/comments | owner, assigned tech, admin | { ticketId, authorId, content } | 201 Comment | 400, 404 |
| DELETE | /api/comments/:id | author, admin | - | 204 | 400, 404 |

User responses always omit `passwordHash`.

## Error Format (All Endpoints)

```json
{
  "statusCode": 400,
  "message": ["title should not be empty"],
  "error": "Bad Request"
}
```
