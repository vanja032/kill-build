---
tags: [visuals, assets]
---

# Asset Registry

Static files live under `client/public/assets/` and are served as `/assets/...`. Path constants: `client/src/config/assets.ts`. Gameplay still uses rectangle placeholders until a real file is dropped into the matching slot.

```text
client/public/assets/
├── sprites/
│   ├── player/        player.png, weapon.png
│   ├── enemies/       bug.png, tech-debt.png
│   ├── companions/    junie.png
│   └── projectiles/   bullet.png, drone-bullet.png
├── arena/             arena.png, floor.png, wall.png, server-rack.png, terminal.png
├── upgrades/          idea.png, clion.png, junie.png
├── backgrounds/       menu.png, victory.png, defeat.png
├── audio/             background_audio.mp3, bullet.wav
├── fonts/
└── ui/
```

| ID | Type | Used by | Status | Path |
|----|------|---------|--------|------|
| player-cube | rect | Player | live placeholder | runtime |
| player-sprite | sprite | Player | slot empty | `/assets/sprites/player/player.png` |
| weapon-sprite | sprite | Player | slot empty | `/assets/sprites/player/weapon.png` |
| bug-cube | rect | Bug | live placeholder | runtime |
| bug-sprite | sprite | Bug | slot empty | `/assets/sprites/enemies/bug.png` |
| techdebt-cube | rect | Tech Debt | live placeholder | runtime |
| techdebt-sprite | sprite | Tech Debt | slot empty | `/assets/sprites/enemies/tech-debt.png` |
| junie-cube | rect | Junie drone | live placeholder | runtime |
| junie-sprite | sprite | Junie | slot empty | `/assets/sprites/companions/junie.png` |
| bullet-sprite | sprite anim | Bullet | live | `/assets/sprites/projectiles/bullet/frame_01.png` … `frame_08.png` |
| drone-bullet-sprite | sprite | Junie shot | slot empty | `/assets/sprites/projectiles/drone-bullet.png` |
| arena-art | sprite | Arena | slot empty | `/assets/arena/` |
| upgrade-* | svg | Official JetBrains product marks (20 tools) | live | `/assets/upgrades/{product}.svg` |
| jetbrains-simple | svg | Official JetBrains simple mark (booth badge) | live | `/assets/brand/jetbrains-simple.svg` |
| screen-bg | image | Menu / win / lose | slot empty | `/assets/backgrounds/` |
| upgrade-cards | UI | Upgrade scene | DOM cards + 8-bit icons | runtime |
| enemy-hp-bar | UI | Bug / TechDebt | MVP | `ui/EnemyHealthBar` |
| booth-qr | UI | `/booth` host page | MVP PNG from `/api/booth` | `booth.html` |
| nickname-field | UI | Menu | MVP DOM input | `ui/NicknameInput` |
| audio-bgm | music | Menu / Game (loop) | live | `/assets/audio/background_audio.mp3` |
| audio-bullet | sfx | Bullet spawn | live | `/assets/audio/bullet.wav` |

Empty folders (`fonts/`, `ui/`) are reserved. Register a file here when it is added.

## Related

- [[Art-Direction]]
- [[Audio]]
