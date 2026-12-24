```json
[
  {
    "id": 2,
    "title": "External monitor flickering",
    "description": "Secondary external monitor turns black for a second then comes back on.",
    "status": "IN_PROGRESS",
    "priority": "MEDIUM",
    "categoryId": 2,
    "authorId": 1,
    "assignedToId": 3,
    "closedAt": null,
    "createdAt": "2026-12-15T10:00:00.000Z",
    "updatedAt": "2026-12-15T10:05:00.000Z",
    "category": {
      "id": 2,
      "name": "Hardware",
      "description": "Monitors, keyboards, printers, and workstation components"
    },
    "author": {
      "id": 1,
      "username": "client",
      "role": "CLIENT",
      "createdAt": "2026-12-15T09:00:00.000Z"
    },
    "assignedTo": {
      "id": 3,
      "username": "tech",
      "role": "TECHNICIAN",
      "createdAt": "2026-12-15T09:00:00.000Z"
    }
  }
]
```

If a ticket is unassigned, `"assignedToId"` and `"assignedTo"` are `null`.
