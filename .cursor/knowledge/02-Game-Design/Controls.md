---
tags: [design, controls]
---

# Controls

Accepted in [[Decision-Log|D-011]].

| Platform | Move | Shoot |
|----------|------|-------|
| Mobile (touch web) | Finger drag / swipe: dominant axis → left, right, up, or down. **No on-screen joystick, pad, or stick** | Automatic |
| Desktop | WASD / arrow keys | Automatic |

## Mobile touch

- Movement comes from touch gesture detection on the play surface, not from a drawn controller.
- Map the finger path to one of four directions (left / right / up / down) from the dominant axis of the drag.
- The HUD stays free of move widgets. Upgrade cards, nickname field, and other UI still use normal taps.
- Prevent the browser from scrolling or zooming the page while the finger is on the game canvas (`touch-action` / preventDefault as needed).

Shooting is never manual — target acquisition is nearest-enemy.

## Related

- [[Player]]
- [[UI-UX|UI/UX]]
