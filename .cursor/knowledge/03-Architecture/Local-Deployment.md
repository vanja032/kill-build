---
tags: [architecture, deployment, booth]
---

# Local Deployment

Booth laptop hosts the game on local Wi-Fi.

Decided in [[Decision-Log|D-007]]. One origin; **two pages**.

## Run

```bash
npm run booth
```

Builds shared + client + server, then Express listens on `0.0.0.0:3000`.

| URL | Role |
|-----|------|
| `http://<laptop-ip>:3000/booth` | Big-screen **host UI** — QR + stats (`booth.html`) |
| `http://<laptop-ip>:3000/` | **Player game** (QR target) — Phaser client |

1. Server listens on all interfaces; serves `client/dist` + `/api`
2. `GET /api/booth` returns LAN URLs + PNG QR (`BoothInfo`) — IP is **not** hard-coded; QR targets `/?play=coop`
3. Host display at `/booth` loads that QR + live CO-OP lobby (`/api/booth/live` + SSE `lobby`)
4. Client calls relative `/api/...`; multiplayer uses same-origin `/ws`
5. Phones on the same Wi-Fi open the game URL; saved nick auto-starts CO-OP from the QR deep-link

Console prints both the player URL and the booth host URL on start.

Dev: open the host page on the Vite origin (`http://<lan-ip>:5173/booth.html`). The QR uses that same origin. `npm run booth` serves the host page on Express (`http://<lan-ip>:3000/booth`); the QR then uses port 3000. The port is not fixed in the QR payload.

## Checklist

- [ ] Firewall allows inbound on the game port (3000)
- [x] HTTP is enough on booth Wi-Fi (MVP assumption)
- [ ] QR tested from a real phone before the event
- [x] Separate host UI vs player UI ([[UI-UX]])

## Related

- [[System-Overview]]
- [[API]]
- [[UI-UX]]
- [[MVP-Scope|MVP Scope]] item 7
