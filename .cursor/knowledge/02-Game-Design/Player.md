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

- Faces via right half / arrows; magenta nose tip shows facing (thin tick, not bullet-sized)
- Visuals live in one **physics Container** (hull + nose) so aim marker never desyncs from the cube under camera follow
- Auto-shoots **only along facing** ([[Combat]], [[Decision-Log|D-017]] / [[Decision-Log|D-020]])
- Moves via left half / WASD ([[Controls]]) with light **ice slide** (`PLAYER.accel` / `PLAYER.friction`) — coasts a bit after release
- **Camera follow:** hard follow (`lerp 1,1`), `roundPixels: false`; world/arena ~3× viewport
- **World bounds:** solid edges (no wrap/teleport)
- Touch pads use **finger-down origin** + hysteresis; `pointercancel` clears stuck move
- Modified by [[Upgrade-System|upgrades]]

## Related

- [[Combat]]
- [[Controls]]
