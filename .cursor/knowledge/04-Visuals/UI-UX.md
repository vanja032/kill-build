---
tags: [visuals, ui]
---

# UI / UX

## HUD (in-run)

- **Left:** Health line bar (`HP`); CO-OP also shows `SHD n` / `OD` under HP when Toolbox shield or CLion overdrive is active
- **Right:** XP line bar (level progress)
- **Center:** Timer + score + Deadline bar; CO-OP also shows `PING … · Hz · kb/s` (color = good/ok/bad)

## World-space (in-run)

- Damaged enemies show a **small HP bar above the body** (`ui/EnemyHealthBar`). Width scales with enemy size; fill turns red at ≤35% HP. **CO-OP** only draws up to **14** nearest damaged bars (pool + cull; hurt enemies prioritized) so crowds stay smooth.
- **CO-OP status VFX:** shield ring + cyan hull stroke; overdrive orange hull; Qodana purple radius ring; poison green fill/stroke on DoT targets.

## Surfaces

| Surface | Who | Content |
|---------|-----|---------|
| **Booth host** (`/booth`) | Laptop / big screen | Clean JetBrains badge; join panel (steps + QR); live stats + **top 10 scores**; up to **200** failed pilots fall in realtime (SSE) — **not** the Phaser game |
| **Player game** (`/`) | Phones | Phaser Menu / Game / Upgrade / GameOver |

## Player overlay flows

| Screen | Content |
|--------|---------|
| Menu | Title + stats; **DOM** nickname + **SOLO | MULTIPLAYER**. Soft keyboard uses centered editing form; Phaser host frozen while typing. Booth QR (`?play=coop`) auto-joins Multiplayer. Sandbox only via `?sandbox=1`. Canvas: `MenuAmbient` |
| Upgrade | Responsive 3 cards (fit short landscape); Junie blurb/title depends on stack; pause world; large tap targets; Lv N/3 |
| Game Over | Shared Solo/CO-OP chrome: banner `CONGRATS` / `EXCEPTION`, `DEADLINE SAVED` / `BUILD FAILED`, player line, kills/score/time; CO-OP adds roster list. Solo silent `/api/runs` save; CO-OP already persisted server-side. Play Again restarts same mode; Menu returns home. Backdrop grid lime/red |

## Mobile first

- In-run: **camera follows player** (centered); world arena ≈ 3× viewport; HUD/pads `scrollFactor 0`
- Arena grid: **cyan-only**, light alpha (~0.28) — no magenta mid-lines
- Canvas **Scale.NONE** + explicit landscape `resize` (fills host edge-to-edge)
- Full-page `#game-container` (`100dvh`, `viewport-fit=cover`)
- **Forced landscape (whole flow):** Menu / Game / Upgrade / GameOver call `ensureLandscape`; portrait CSS-rotate + locked landscape px size; pointer remap; `orientation.lock` on Start / FS / first tap / each scene
- **Fullscreen layout:** `#game-container` is the FS target. On enter/exit, `invalidateLandscapeLock` + remasure (`onFullscreenLayoutChange`). Landscape FS fills with `inset:0; width/height:100%` (no stale pre-FS box / right strip). Portrait FS still CSS-rotates a centered landscape surface.
- Soft keyboard: `freezeLandscapeLayout` / ignore visualViewport shrink so rotated host width does not collapse.
- Invisible half-screen pads: left = move, right = aim; finger-down origin ([[Controls]], [[Decision-Log|D-020]]); controls overlay places each stick graphic in the **center of its half**
- Scene reuse: Menu/GameOver clear GO refs on SHUTDOWN; Game MENU stops systems with `ended` gate (no update-on-destroyed)
- **FULLSCREEN** button top-right on Menu and in-run; FS change remasures host + resets pads
- Large tap targets for menu Start, upgrade cards, nickname
- Avoid hover-only affordances

## Look

- **Neon bit** chrome across Menu / HUD / Upgrade / Game Over / booth host ([[Art-Direction]]).
- Player chrome (menu title, HUD, controls hint, upgrade cards, game over, MENU) is **HTML above the canvas** (`ui/overlay.css`), so text stays sharp. The arena, player, and enemies stay on the Phaser canvas (`z-index: 1`; chrome ≥ 100).
- Upgrade cards use official JetBrains SVG marks.
- Each upgrade card shows a short **tool purpose** line above the box (what the JetBrains product is for), then product name + power + effect inside the box.
- After a pick, a full-screen black **tool about** panel shows a longer product description + **OK** before the run resumes.
- Upgrade / start-hint / game-over overlays use a **100% black** mask (`#000`). Upgrade (z 400) sits above HUD chrome (z 200) so HP/XP/MENU/FS vanish and only the pick UI stays in focus.
- First-run controls hint (z 400, solid black over HUD): left/right pad labels, vertical divider between pads, **TAP TO CONTINUE** below; paused until tap.
- In-game MENU uses `click` + deferred Menu + NicknameInput arm delay so the same gesture cannot auto-press START RUN.
- In-run chrome row: **hamburger MENU | HP | center | XP | fullscreen** — icons flank the bars, no overlap.
- Pixel + mono fonts; cyan/magenta/lime accents on void black.

## Text sharpness

- Booth `/booth` uses **DOM** text (native DPI — always crisp).
- Player Phaser UI uses canvas Text with `resolution: devicePixelRatio` via `config/display.ts` `textStyle()`, plus scale `autoRound` — otherwise FIT-scaling looks muddy on Retina.

## Related

- [[Controls]]
- [[Art-Direction]]
