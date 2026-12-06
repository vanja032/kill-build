---
tags: [architecture, api]
---

# API

Contract: [[Decision-Log|D-009]]. Same origin: [[Decision-Log|D-007]]. Body limit stays 100kb.

| Method | Path | Success | Failure |
|--------|------|---------|---------|
| `GET` | `/api/booth` | `200` [[Local-Deployment|BoothInfo]] | `500` `{ "error" }` |
| `GET` | `/api/booth/events` | SSE stream (`failed` / `saved` / `ping`) | connection drop |
| `POST` | `/api/runs` | `201` `{ "id" }` | `400` `{ "error" }` |
| `GET` | `/api/stats` | `200` stats object | `500` `{ "error" }` |

## `GET /api/booth`

```json
{
  "port": 3000,
  "primaryUrl": "http://192.168.x.x:3000",
  "urls": ["http://192.168.x.x:3000"],
  "qrDataUrl": "data:image/png;base64,…"
}
```

The booth page sends `?origin=` from `window.location.origin`. The QR and `primaryUrl` use that host and port (Vite dev or Express). A localhost origin is rewritten to a LAN address on the same port so a phone can open it. `PORT` is only the fallback when `origin` is missing. Consumed by the **booth host page**, not the player Menu.

## `POST /api/runs`

| Field | Rule |
|-------|------|
| `nickname` | string, trimmed, 1–16 characters, no control characters |
| `score` | integer ≥ 0 |
| `kills` | integer ≥ 0 |
| `timeLeft` | integer 0–120 |
| `saved` | boolean |

Stored in [[Database]] as `time_left`. Extra fields are ignored. Missing or invalid fields are `400`.

## `GET /api/stats`

```json
{
  "totalSaved": 0,
  "highScore": null,
  "top10": [],
  "recentSaved": [{ "id": 2, "nickname": "neo", "score": 900 }],
  "recentFailed": [{ "id": 1, "nickname": "ada", "score": 120 }]
}
```

`highScore` is `{ "nickname", "score" }` when a run exists. `top10` items are `{ "id?", "nickname", "score", "saved" }` — **best scores** for the booth QR leaderboard. `recentSaved` is newest wins (optional). `recentFailed` is newest-first failed runs (up to 200) for the booth graveyard. Menu shows total saved and high score (MVP-6). GameOver posts via `client/src/api/client.ts`.

## Related

- [[Backend-Architecture]]
- [[Database]]
- [[Scoring]]
