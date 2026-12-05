---
tags: [architecture, database]
---

# Database

SQLite via Node built-in `node:sqlite` (`DatabaseSync`) — [[Decision-Log|D-016]]. File: `server/data/kill-build.sqlite` (gitignored). Primary table:

## `runs`

| Column | Type | Notes |
|--------|------|-------|
| `id` | PK | |
| `nickname` | text | Player-entered |
| `score` | number | See [[Scoring]] |
| `kills` | number | |
| `time_left` | number | Seconds remaining at end. API field is `timeLeft` ([[API]]) |
| `saved` | bool | Deadline saved? |
| `created_at` | timestamp | |

## Derived stats (API)

- Total deadlines saved (all players)
- High score + nickname
- Top 10 leaderboard (stretch)

Live client state is not stored here — see [[Gameplay-Data]]. Only finished runs.

## Related

- [[API]]
- [[Gameplay-Data]]
- [[Backend-Architecture]]
