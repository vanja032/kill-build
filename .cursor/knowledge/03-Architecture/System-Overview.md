---
tags: [architecture, overview]
---

# System Overview

```text
Laptop / TV ──► /booth   (QR + stats host UI)
Phone        ──► /       (Phaser player game)
        │  HTTP (local Wi-Fi)
        ▼
┌───────────────────┐     REST      ┌────────────────────┐
│ Vite client       │ ───────────► │ Express + SQLite   │
│ index + booth     │              │ server/            │
└───────────────────┘              └────────────────────┘
```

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
