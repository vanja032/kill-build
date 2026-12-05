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

- Faces via left stick / arrows; yellow tip shows facing
- Auto-shoots **only along facing** ([[Combat]], [[Decision-Log|D-017]])
- Moves via right stick / WASD ([[Controls]])
- Modified by [[Upgrade-System|upgrades]]

## Related

- [[Combat]]
- [[Controls]]
