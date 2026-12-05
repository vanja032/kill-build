---
tags: [design, controls]
---

# Controls

[[Decision-Log|D-020]] halves. Canvas fills the viewport (Scale.RESIZE; any aspect).

| Platform | Move | Aim / face | Shoot |
|----------|------|------------|-------|
| Mobile (touch web) | **Left half** of screen | **Right half** of screen | Automatic **only along facing** |
| Desktop | WASD | Arrow keys | Automatic **only along facing** |

## Touch halves (invisible)

- No on-screen joystick art. Pads are invisible.
- Touch anywhere in a half; direction is from the **finger-down point** toward the current finger (classic stick).
- Slide to change direction; lift to stop / keep last facing (aim).
- First run shows a short **controls overlay** (tap to dismiss).
- **Multi-touch:** both halves can be used at once (`activePointers: 4`).

## Fullscreen

Player UI has a **FULLSCREEN** control (top-right). Uses Phaser `scale.startFullscreen` / Fullscreen API from a tap gesture. Enter/exit remasures `#game-container` (`forceLandscape.onFullscreenLayoutChange`) and **reset half-pads** so a lost `pointerup` cannot leave the left move pad stuck.

## Related

- [[Player]]
- [[Combat]]
- [[UI-UX|UI/UX]]
