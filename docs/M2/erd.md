# Entity-Relationship Diagram (M2)

Database: PostgreSQL 16 (Docker), managed via Prisma ORM (`ticket_api/prisma/schema.prisma`).

## ERD

```mermaid
erDiagram
    User {
        Int id PK
        String username UK
        String passwordHash
        Role role "default CLIENT"
        DateTime createdAt
    }

    Category {
        Int id PK
        String name UK
        String description "nullable"
    }

    Ticket {
        Int id PK
        String title
        String description "nullable"
        TicketStatus status "default OPEN"
        TicketPriority priority "default MEDIUM"
        Int categoryId FK
        Int authorId FK
        Int assignedToId FK "nullable"
        DateTime closedAt "nullable"
        DateTime createdAt
        DateTime updatedAt
    }

    Comment {
        Int id PK
        Int ticketId FK
        Int authorId FK "nullable"
        String content
        Boolean isSystem "default false"
        DateTime createdAt
    }

    Category ||--o{ Ticket : "categorizes"
    User ||--o{ Ticket : "authors (TicketAuthor)"
    User |o--o{ Ticket : "assigned to (TicketAssignee)"
    Ticket ||--o{ Comment : "has (onDelete Cascade)"
    User |o--o{ Comment : "writes"
```

## Enums

| Enum | Values |
|---|---|
| `Role` | `CLIENT`, `TECHNICIAN`, `ADMIN` |
| `TicketStatus` | `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `CANCELLED` |
| `TicketPriority` | `LOW`, `MEDIUM`, `HIGH` |

## Relation Design Choice (M2 Explain)

**Question:** *Why did you choose this relation (1-N or N-N) between two of your entities?*

I chose a **one-to-many (1-N)** relation between `Category` and `Ticket`: one `Category` can have many `Ticket` records, and each `Ticket` belongs to exactly one `Category` through the `categoryId` foreign key. In an IT helpdesk workflow, each issue needs one primary category (such as Network, Hardware, or Software) so technicians can filter and route queues cleanly without ambiguity, and it avoids the extra join table and query complexity of an N-N relation. For the same reason, `Ticket` to `Comment` is also 1-N (with `onDelete: Cascade`), because every discussion reply or system event belongs strictly to one ticket thread.
