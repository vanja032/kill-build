---
tags: [architecture, api]
---

# API

Contract: [[Decision-Log|D-009]]. Same origin: [[Decision-Log|D-007]]. Body limit stays 100kb.

| Method | Path | Success | Failure |
|--------|------|---------|---------|
| `POST` | `/api/runs` | `201` `{ "id" }` | `400` `{ "error" }` |
| `GET` | `/api/stats` | `200` stats object | `500` `{ "error" }` |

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
  "top10": []
}
```

`highScore` is `{ "nickname", "score" }` when a run exists. `top10` items are `{ "nickname", "score", "saved" }`. The MVP UI shows total saved and high score. The array is part of the contract so the stretch board does not change the route.

## Related

- [[Backend-Architecture]]
- [[Database]]
- [[Scoring]]
