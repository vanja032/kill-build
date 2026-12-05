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
2. `GET /api/booth` returns LAN URLs + PNG QR (`BoothInfo`) — IP is **not** hard-coded
3. Host display at `/booth` loads that QR; phones scan into `/` (player game)
4. Client calls relative `/api/...`
5. Phones on the same Wi-Fi open the game URL

Console prints both the player URL and the booth host URL on start.

Dev: Vite serves `http://localhost:5173/booth.html` (player still `:5173/`).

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
