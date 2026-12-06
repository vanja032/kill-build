---
tags: [architecture, multiplayer, performance]
---

# Performance Benchmarks

Measured with `npm run mp:load -w server` against local `ws://127.0.0.1:3000/ws` on 2026-12-06. Target **30 Hz** sim/snap, 5 players unless noted.

## Current (binary snapshots + enemy/projectile deltas)

| Scenario | Players | E / P | Snap Hz | Inbound (all) | Avg RTT | Avg snap | Buf | Err |
|----------|---------|-------|---------|---------------|---------|----------|-----|-----|
| Gameplay | 5 | real | ~22 | **~221 kbps** | 0.4 ms | **~227 B** | 0 | 0 |
| Medium sandbox | 5 | 300 / 300 | ~22 | ~6.1 Mbps | 0.4 ms | ~7.1 KB | 0 | 0 |
| Heavy sandbox | 5 | 500 / 500 | ~22 | ~10 Mbps | 0.4 ms | ~11.7 KB | 0 | 0 |

### Progression (gameplay avg snap / inbound)

| Step | Avg snap | Inbound (5p) |
|------|----------|--------------|
| Full JSON bullet stream | ~8.2 KB | ~8.7 Mbps |
| Projectile deltas (JSON) | ~1.7 KB | ~1.5 Mbps |
| + enemy compact (JSON) | ~1.3 KB | ~1.2 Mbps |
| + **binary snapshots** | **~227 B** | **~221 kbps** |

### Host preflight addendum (2026-12-06)

| Scenario | Players | Notes | Avg snap | Err |
|----------|---------|-------|----------|-----|
| Gameplay | 2 | `mp:load -- 2 -1 0 8` | ~695 B | 0 |
| Sandbox light | 2 | 80e / 40p / 8s | ~1.6 KB | 0 |

## Findings

- Binary snaps cut gameplay payload ~6× vs last JSON delta pass; sandbox full-stream also ~6× smaller than JSON equivalent.
- Control messages remain JSON; only `WORLD_SNAPSHOT` / `INITIAL_WORLD_STATE` are binary.
- Phase 10 engineering gate closed; booth operators still tick [[Phone-LAN-Checklist]] device rows on real phones.

## Related

- [[Performance-Strategy]]
- [[Server-Simulation]]
- [[Network-Protocol]]
