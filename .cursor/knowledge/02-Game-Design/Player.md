---
tags: [design, player]
---

# Player

Placeholder art: **colored cube** (`Phaser.GameObjects.Rectangle`).

## Stats

| Stat | Role |
|------|------|
| HP | Survive contact damage; 0 → `BUILD FAILED` |
| Move speed | Arena traversal |
| Damage | Per-bullet (or hit) damage |
| Fire rate | Auto-shot cadence |

## Behavior

- Auto-shoots at the **nearest** enemy
- Movement via [[Controls]]
- Modified by [[Upgrade-System|upgrades]]

## Related

- [[Combat]]
- [[Controls]]
