---
tags: [architecture, overview]
---

# System Overview

```text
Phone / desktop browser
        │  HTTP (local Wi-Fi)
        ▼
┌───────────────────┐     REST      ┌────────────────────┐
│ Vite + Phaser 3   │ ───────────► │ Express + SQLite   │
│ client/           │              │ server/            │
└───────────────────┘              └────────────────────┘
        ▲
        │ QR → http://<laptop-ip>:<port>
   Booth laptop hosts both
```

| Layer | Stack |
|-------|--------|
| Game | Phaser 3 + TypeScript + Vite |
| Backend | Node + Express + SQLite |
| Access | Laptop on local Wi-Fi; QR to laptop IP |

## Related

- [[Game-Architecture]]
- [[Backend-Architecture]]
- [[Coding-Standards]]
- [[Gameplay-Data]]
- [[Before-Development]]
- [[Local-Deployment]]
