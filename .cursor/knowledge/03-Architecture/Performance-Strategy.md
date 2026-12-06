---
tags: [architecture, multiplayer, performance]
---

# Performance Strategy

## Measure first

In-game overlay (`NetworkMetrics`): FPS, frame p95, RTT, jitter, snapshot Hz/size, buffer underruns, server tick ms/p95, event-loop lag.

CLI: `npm run mp:load -w server -- <players> <enemies> <projectiles> <seconds>`

## Sandbox presets

| Preset | Enemies | Projectiles |
|--------|---------|-------------|
| Baseline | 0 | 0 |
| Light | 100 | 100 |
| Medium | 300 | 300 |
| Heavy | 500 | 500 |
| Stress | 1000 | 1000 |

## Client hotspots (CO-OP crowds)

- Enemy HP bars: max **10** nearest damaged (`EntityRenderer`); pool reuse; hide full-HP.
- Enemy bodies: fill-only rectangles (no stroke) in MP.
- Arena: full Solo FX with ~20 Hz redraw + camera cull (no lite floors-only mode).
- Projectiles: single Graphics batch, soft draw cap ~160.

## Targets (initial)

- Single-room tick p95 &lt; 10 ms at medium
- Snapshot preferably &lt; 5 KB at medium (JSON may exceed — measure then binary)
- No unbounded `bufferedAmount` growth

## Related

- [[Performance-Benchmarks]]
- [[Server-Simulation]]
- [[Implementation-Roadmap]]
