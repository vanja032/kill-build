---
tags: [architecture, overview]
---

# System Overview

```text
Laptop / TV ──► /booth   (QR + stats host UI, SSE)
Phone        ──► /       (Phaser: SOLO or CO-OP)
        │  HTTP /api  +  WS /ws  (local Wi-Fi)
        ▼
┌───────────────────┐  REST+WS  ┌──────────────────────────┐
│ Vite client       │ ────────► │ Express + SQLite + rooms │
│ index + booth     │           │ server/                  │
└───────────────────┘           └──────────────────────────┘
```

Co-op details: [[Multiplayer-Overview]].

| Layer | Stack |
|-------|--------|
| Player game | Phaser 3 + **TypeScript** + Vite (`/`) |
| Booth host | Static HTML/TS page (`/booth`) |
| Backend | Node + Express + **TypeScript** + SQLite |
| Access | Same Wi‑Fi; QR on `/booth` opens `/` |

Language: [[Decision-Log|D-014]] / [[Coding-Standards]] — TypeScript only for app code.

## Related

- [[Game-Architecture]]
- [[Backend-Architecture]]
- [[Coding-Standards]]
- [[Gameplay-Data]]
- [[Before-Development]]
- [[Local-Deployment]]
