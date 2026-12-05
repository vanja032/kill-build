---
tags: [architecture, backend]
---

# Backend Architecture

Node + Express + SQLite under `server/`. Rules: [[Coding-Standards]].

## Layout

```text
server/
└── src/
    ├── index.ts         # listen, body limit, static client
    ├── routes/          # POST /api/runs, GET /api/stats
    ├── db/              # connection + parameterized SQL
    └── validation/      # run payload checks
```

Routes call validation, then `db/`. They do not embed SQL.

## Responsibilities

- Accept finished runs (`POST /api/runs`)
- Aggregate booth stats (`GET /api/stats`)
- Persist to [[Database]]

Serve (or proxy) the built client for booth hosting — see [[Local-Deployment]].

## Related

- [[API]]
- [[Coding-Standards]]
- [[System-Overview]]
