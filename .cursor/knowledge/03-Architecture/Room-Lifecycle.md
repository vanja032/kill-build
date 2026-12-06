---
tags: [architecture, multiplayer, lifecycle]
---

# Room Lifecycle

States: `WAITING` → `RUNNING` → `COMPLETED` | `FAILED` → `DISPOSED`

## Death / respawn (D-023)

- Dead player leaves the arena (flag bit1); score/kills kept
- Booth graveyard: SSE `failed` event on death (**no** SQLite insert — match end persists)
- Respawn cooldown: **10s** (`MP_CONFIG.respawnCooldownMs`)
- Server **auto-respawns** when cooldown elapses (client request is optional backup)
- Full HP, same room; timer/deadline unchanged; kills kept
- Room does **not** wipe-fail while players are still connected (timer/deadline end the match)

## Upgrades (Phase 7)

- Full Solo upgrade set in `shared/src/sim/mpUpgrades.ts` (20 products × 3)
- Level-up from kill thresholds; server opens offer (8s timeout → auto-pick first)
- Room **never pauses**; picker is a bottom strip (`kb-mp-upgrade`)
- All Solo combat effects applied server-side (crit, parallel/burst/multidir, explode, pulse, mark, weaken, regen, shield, etc.)
- Co-op HUD matches Solo chrome (HP / XP / deadline / timer / score)

## Match end (Phase 8)

- Timer / deadline already end the room (`COMPLETED` / `FAILED`)
- `MATCH_ENDED` includes per-player roster (kills/score/deaths/level)
- One SQLite `runs` row per seat (sandbox skipped); `saved=1` only on COMPLETED
- Booth SSE: winners on COMPLETED; mid-death graveyard stays animation-only
- Room disposes ~12s after end

## Disconnect

- 15s seat hold; reconnect with `sessionToken`
- After grace: seat removed (`PLAYER_LEFT`)

## Related

- [[Multiplayer-Overview]]
- [[Network-Protocol]]
- [[Upgrade-System]]
- [[Implementation-Roadmap]]
