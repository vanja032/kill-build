---
tags: [visuals, art]
---

# Art Direction

MVP: **cubes only** — colored `Phaser.GameObjects.Rectangle` placeholders with neon strokes. Sprite slots are reserved under `client/public/assets/` ([[Asset-Registry]]); drop a PNG into the matching path before wiring a loader.

| Entity | Placeholder |
|--------|-------------|
| Bullet | 8-frame cyan pixel loop (`frame_01`–`frame_08`, points right, rotates with velocity) |
| Player | Cyan cube + yellow nose |
| Bug | Hot-pink cube |
| Tech Debt | Dark cube + violet stroke |
| Junie drone | Magenta cube |

## Neon bit UI

- Fonts: **Press Start 2P** (titles), **Share Tech Mono** (body)
- Palette: deep void `#05060a`, cyan `#00f0ff`, magenta `#ff2bd6`, lime `#39ff14`, hot `#ff3366`
- Shared tokens: `client/src/config/theme.ts` (`NEON`, `paintNeonBackdrop`, `neonPixel` / `neonMono`)
- Hard edges (no soft radius on DOM chrome), grid floors, corner ticks, glow shadows

Menu nickname screen: `visuals/MenuAmbient` — dim cyan player cube + muzzle sparks firing the real bullet sprite loop into empty space (soft motes), behind DOM chrome.

In-run arena: animated neon void (`visuals/ArenaBackdrop`) — static floor rects + redrawn FX layer (scrolling circuit grid, soft blooms, data motes, code-rain streaks, circuit hubs, ambient pulse rings, dual scan sweeps, pulsing corner ticks). Kept light for mobile; camera `roundPixels` + post-physics HP bar sync to avoid start-of-run shimmer.

Kill FX (`visuals/KillFx`): short neon shard burst + expanding ring on every enemy death (contact/hurt and bullet paths), tinted by enemy kind.

Hit feedback (`visuals/DamageFlash`): red edge vignette on the camera when the player takes damage; fades quickly.

Tone: arcade survival shooter, JetBrains product education on upgrade cards — not a full branded marketing site UI.

## Related

- [[Asset-Registry]]
- [[UI-UX]]
