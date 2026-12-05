---
tags: [architecture, backend]
---

# Backend Architecture

Node + Express + `node:sqlite` under `server/` ([[Decision-Log|D-016]]), written in **TypeScript** (`.ts`, strict, ESM — [[Decision-Log|D-014]]). Monorepo workspace [[Decision-Log|D-015]]. Rules: [[Coding-Standards]].

## Layout

```text
server/
└── src/
    ├── index.ts         # listen, body limit, static client, LAN log
    ├── booth/           # lanUrls for QR
    ├── routes/          # /api/booth, /api/runs, /api/stats
    ├── db/              # connection + parameterized SQL
    └── validation/      # run payload checks
```

Routes call validation, then `db/`. They do not embed SQL.

## Responsibilities

- Booth QR payload (`GET /api/booth`)
- Accept finished runs (`POST /api/runs`)
- Aggregate booth stats (`GET /api/stats`)
- Persist to [[Database]]

Serve the built client for booth hosting — `npm run booth` ([[Local-Deployment]]).

## Related

- [[API]]
- [[Coding-Standards]]
- [[System-Overview]]
