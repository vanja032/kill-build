---
tags: [design, upgrade, product]
---

# Junie

| Field | Value |
|-------|-------|
| Max stack | 3 |
| Code module | `client/src/upgrades/junie.ts` + `entities/JunieDrone.ts` |

## Stacks

| Stack | Effect | Card title / copy |
|-------|--------|-------------------|
| 1 | Orbiting companion **only** (no guns) | Junie — Orbiting companion (no guns yet) |
| 2 | Arms the drone — auto-shoots nearest enemy | **Junie Armed** — only meaningful once stack ≥ 1 |
| 3 | Faster drone fire rate | Junie — Upgrade drone firepower |

The drone is a **child of the player container** so the orbit stays locked while the camera follows (no vibration).

## Related

- [[Upgrade-System]]
- [[IntelliJ-IDEA]] · [[CLion]]
- [[Combat]]
