---
tags: [visuals, ui]
---

# UI / UX

## HUD (in-run)

- **Left:** Health line bar (`HP`)
- **Right:** XP line bar (level progress)
- **Center:** Timer + score + Deadline bar

## World-space (in-run)

- Every enemy shows a **small HP bar above its body** (`ui/EnemyHealthBar`). Width scales with enemy size; fill turns red at ≤35% HP.

## Surfaces

| Surface | Who | Content |
|---------|-----|---------|
| **Booth host** (`/booth`) | Laptop / big screen | Brand, large QR, play URL, live stats — **not** the Phaser game |
| **Player game** (`/`) | Phones | Phaser Menu / Game / Upgrade / GameOver |

## Player overlay flows

| Screen | Content |
|--------|---------|
| Menu | Title + stats on canvas; **DOM** nickname + large Start stacked at bottom (not behind input) |
| Upgrade | Responsive 3 cards (fit short landscape); Junie blurb/title depends on stack; pause world; large tap targets; Lv N/3 |
| Game Over | `DEADLINE SAVED` / `BUILD FAILED`, score; auto-save with Menu nickname → `POST /api/runs`; **stop self** before Play Again / Menu |

## Mobile first

- In-run: **camera follows player** (centered); world arena ≈ 3× viewport; HUD/pads `scrollFactor 0`
- Arena grid: **cyan-only**, light alpha (~0.28) — no magenta mid-lines
- Canvas **Scale.NONE** + explicit landscape `resize` (fills host edge-to-edge)
- Full-page `#game-container` (`100dvh`, `viewport-fit=cover`)
- **Forced landscape (whole flow):** Menu / Game / Upgrade / GameOver call `ensureLandscape`; portrait CSS-rotate + `vh×vw` size; pointer remap; `orientation.lock` on Start / FS / first tap / each scene
- Invisible half-screen pads: left = move, right = aim; finger-down origin ([[Controls]], [[Decision-Log|D-020]]); brief controls overlay on first run (pads disabled until dismiss)
- Scene reuse: Menu/GameOver clear GO refs on SHUTDOWN; Game MENU stops systems with `ended` gate (no update-on-destroyed)
- **FULLSCREEN** button top-right on Menu and in-run
- Large tap targets for menu Start, upgrade cards, nickname
- Avoid hover-only affordances

## Look

- **Neon bit** chrome across Menu / HUD / Upgrade / Game Over / booth host ([[Art-Direction]]).
- Pixel + mono fonts; cyan/magenta/lime accents on void black.

## Text sharpness

- Booth `/booth` uses **DOM** text (native DPI — always crisp).
- Player Phaser UI uses canvas Text with `resolution: devicePixelRatio` via `config/display.ts` `textStyle()`, plus scale `autoRound` — otherwise FIT-scaling looks muddy on Retina.

## Related

- [[Controls]]
- [[Art-Direction]]
