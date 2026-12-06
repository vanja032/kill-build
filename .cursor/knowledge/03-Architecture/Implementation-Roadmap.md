---
tags: [architecture, multiplayer, roadmap]
---

# Implementation Roadmap

| Phase | Status | Notes |
|-------|--------|-------|
| 0 Docs + protocol | done | Vault notes + `shared` protocol |
| 1 Foundation | done | `/ws`, rooms, join/leave |
| 2 Movement | done | Auth move + interp |
| 3 Sandbox + metrics | done | Load presets + overlay + `mp:load` + first benchmarks |
| 4 Enemies | done | Real spawn/chase + spatial hash |
| 5 Combat | done | Auto-fire, hits, kills, deadline/timer end |
| 6 Lifecycle | done | Death, 10s respawn, booth SSE graveyard |
| 7 Upgrades | done | Non-pause IDEA/CLion/Junie + server pool |
| 8 Match | done | MATCH_ENDED roster + SQLite + dispose |
| 9 Booth | done | QR `?play=coop` + live lobby on `/booth` |
| 10 Optimize | done | Binary snaps, soak, phone hardening, feel/VFX parity; [[Phone-LAN-Checklist]] host preflight logged — tick device rows at booth |
| Upgrades full | done | All 20 Solo products on MP sim |
| HUD parity | done | Solo-style HP/XP/deadline HUD in CO-OP |
| Feel parity | done | Arena/flash/hint, bullet sprites, pulse/fuse/mark VFX, KillFx, tool-about |

Gate: do not expand full gameplay until Phase 3 budgets are understood.

## Related

- [[Multiplayer-Overview]]
- [[Task-Board]]
