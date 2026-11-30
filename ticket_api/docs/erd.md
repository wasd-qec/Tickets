# Entity Relationship Diagram (M2)

```mermaid
erDiagram
    User {
        Int id PK
        String username UK
        String passwordHash
        Role role
        DateTime createdAt
    }

    Category {
        Int id PK
        String name UK
        String description
    }

    Ticket {
        Int id PK
        String title
        String description
        TicketStatus status
        TicketPriority priority
        Int categoryId FK
        Int authorId FK
        Int assignedToId FK
        DateTime closedAt
        DateTime createdAt
        DateTime updatedAt
    }

    Comment {
        Int id PK
        Int ticketId FK
        Int authorId FK
        String content
        Boolean isSystem
        DateTime createdAt
    }

    Category ||--o{ Ticket : "categorizes"
    User ||--o{ Ticket : "authors"
    User |o--o{ Ticket : "assigned to"
    Ticket ||--o{ Comment : "has (cascade)"
    User |o--o{ Comment : "writes"
```

## Enums

- `Role`: `CLIENT`, `TECHNICIAN`, `ADMIN`
- `TicketStatus`: `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `CANCELLED`
- `TicketPriority`: `LOW`, `MEDIUM`, `HIGH`

## Relationships (1-N)

- `Category` (1) to `Ticket` (N): Each ticket belongs to one category; a category can hold many tickets.
- `User` (1) to `Ticket` (N) via `authorId`: Each ticket has one creator; a user can create many tickets.
- `User` (1) to `Ticket` (N) via `assignedToId` (nullable): Each ticket is unassigned or assigned to one staff user.
- `Ticket` (1) to `Comment` (N) via `ticketId`: Deleting a ticket cascades to its comments.
- `User` (1) to `Comment` (N) via `authorId` (nullable): Links user comments to their author while allowing system activity events (`isSystem: true`).
