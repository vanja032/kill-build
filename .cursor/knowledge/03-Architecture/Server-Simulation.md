---
tags: [architecture, multiplayer, server]
---

# Server Simulation

- Fixed timestep via `SimulationScheduler` (default 30 Hz)
- Pure kinematic motion (`shared/src/sim/playerMotion.ts`) — CO-OP uses snappy `MP_MOTION_TUNING` (almost no ice coast); Solo keeps its own ice feel
- Rooms isolated; one scheduler updates all rooms
- Sandbox: orbiting fake enemies + bouncing projectiles for load tests
- Gameplay: weighted edge spawn, chase nearest player, auto-fire, spatial-hash hits, deadline/timer end
- Hard live-enemy cap: 40 (enforced in `spawnEnemyAt`; spawn / opening / scopeCreep cannot exceed); soft projectile cap 220 (drop farthest)
- Spatial hash reuses cell buckets across ticks (avoids per-tick GC that hitch long matches)
- Opening wave delayed ~3.2s after RUNNING; join/respawn invulnerability ~4s (all damage blocked) so controls-hint / settle cannot soft-lock into a death
- Disconnect grace 15s; seat cleanup then `PLAYER_LEFT`

## Load harness

```bash
npm run mp:load -w server -- 5 300 300 20
npm run mp:load -w server -- 5 -1 0 12   # real gameplay spawn+combat
```

Args: players, enemies (`-1` = gameplay), projectiles, seconds.

## Related

- [[Multiplayer-Architecture]]
- [[Performance-Strategy]]
