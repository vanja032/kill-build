---
tags: [dev, multiplayer, booth, phone]
---

# Phone LAN Checklist

Booth pass after Phase 10. Run on **2+ phones** + host `/booth` on the same Wi‑Fi.

## Host preflight (automated — 2026-12-06)

| Check | Result |
|-------|--------|
| `GET /` → 200 | pass |
| `GET /booth` → 200 | pass |
| `GET /api/booth` → `primaryUrl` includes `?play=coop` | pass (`http://192.168.15.192:3000/?play=coop`) |
| `mp:load` sandbox 2p / 80e / 40p / 8s | pass · 0 errors · tick p95 ~0.06 ms |
| `mp:load` gameplay `2 -1 0 8` | pass · 0 errors · avg snap ~695 B · ~25 Hz · bufferedAmount 0 |

Re-run host preflight after a big client rebuild:

```bash
npm run build -w client
npm run mp:load -w server -- 2 -1 0 8
curl.exe -s http://127.0.0.1:3000/api/booth?origin=http://127.0.0.1:3000
```

## Setup (devices)

1. Host: fresh `client` dist + server on `:3000` (LAN IP in console).
2. Open `/booth` on the big screen — QR must open `?play=coop`.
3. Phones scan QR (or open `http://<lan-ip>:3000/?play=coop`).

## Device pass criteria

| Check | OK? |
|-------|-----|
| Landscape lock / rotate prompt feels right | |
| Nickname + auto CO-OP when nick stored | |
| Twin sticks move/aim; no stuck fingers after rotate / fullscreen | |
| 2–5 players share one room; booth lobby count updates | |
| Bullet sprites visible (not only yellow dots) mid-fight | |
| Upgrades strip + tool-about without freezing others | |
| TeamCity/explode pulse rings + YouTrack magenta mark readable | |
| Death → ~10s → respawn; no jump-to-origin / far muzzle | |
| Booth graveyard SSE on death | |
| Match end overlay + scores | |
| Background app ~10s → resume reconnects (same seat) | |
| Crowd of enemies near player stays smooth (lite arena / bar cap) | |
| No rubber-band rewind after ~2 min | |
| FPS feel OK; no metrics overlay in CO-OP | |

## Notes

- CO-OP hides `NetworkMetrics` (sandbox still shows it).
- Snapshots are binary; gameplay includes optional `combatFx` + `markedEnemyIds`.
- `?play=coop` is stripped after join so Menu return does not auto-loop.
- Timestamp rewind / lag-comp hit history is **out of scope** (server-auth 30 Hz + swept hits).

## Related

- [[Implementation-Roadmap]]
- [[Local-Deployment]]
- [[Performance-Benchmarks]]
- [[Task-Board]]
