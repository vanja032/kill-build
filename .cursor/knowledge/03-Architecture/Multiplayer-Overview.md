---
tags: [architecture, multiplayer]
---

# Multiplayer Overview

Server-authoritative co-op on branch `multiplayer` (D-023). Solo Phaser path stays intact via Menu **SOLO**.

## Goals

- Up to **5** players per room over local Wi-Fi (`/ws`)
- Smooth movement via snapshot interpolation (not WS→sprite assignment)
- Performance sandbox before full combat/upgrades parity

## Loops

| Loop | Rate | Owner |
|------|------|-------|
| Simulation | 30 Hz fixed | `SimulationScheduler` |
| Snapshots | 20 Hz | `GameRoom` |
| Render | ~60 FPS | Phaser `Multiplayer` scene |

## Entry points

| Menu | Scene |
|------|-------|
| CO-OP | `MultiplayerGameScene` (sandbox off) |
| MP SANDBOX | same scene + configurable fake enemies/projectiles + metrics overlay |
| SOLO | existing `GameScene` |

## Related

- [[Multiplayer-Architecture]]
- [[Network-Protocol]]
- [[Server-Simulation]]
- [[Client-Interpolation]]
- [[Performance-Strategy]]
- [[Implementation-Roadmap]]
- [[Backend-Architecture]]
- [[Game-Architecture]]
