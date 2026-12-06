---
tags: [architecture, multiplayer]
---

# Multiplayer Architecture

```text
Phone ──WS /ws──► RoomManager ──► GameRoom ──► MatchSimulation (30 Hz)
                      │                │
                      │                └── SnapshotEncoder/JSON (20 Hz)
                      └── SimulationScheduler (shared)
```

- **Source of truth:** server positions, combat (later), timer, deadline
- **Client:** input, render, interpolation, HUD, VFX
- **Shared:** `@kill-build/shared` protocol + `integratePlayerMotion`
- **Fixed MP arena:** 2400×1400 (not viewport-scaled)
- **Booth SSE** (`liveHub`) stays separate from match WS

## Key paths

- `server/src/multiplayer/*`
- `client/src/multiplayer/*`
- `shared/src/protocol/*`, `shared/src/sim/*`

## Related

- [[Multiplayer-Overview]]
- [[Network-Protocol]]
- [[Server-Simulation]]
- [[Client-Interpolation]]
