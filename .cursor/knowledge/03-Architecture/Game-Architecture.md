---
tags: [architecture, client]
---

# Game Architecture

## Stack

Phaser 3 + TypeScript + Vite. Placeholders = `Phaser.GameObjects.Rectangle`.

Scaffold with the current official command after a Context7 check. On 2026-12-05 that command was `npm create @phaserjs/game@latest`. Move the generated files into the layout below and delete the sample scene.

Physics is Arcade (fixed step). Matter is not used. Tunable numbers live in one module ([[Decision-Log|D-008]]).

## Layout

Rules: [[Coding-Standards]]. One file, one job. No second copy of a scene, entity, or system.

```text
client/
├── index.html
├── vite.config.ts
└── src/
    ├── main.ts          # boot only
    ├── game/            # Phaser.Game config
    ├── scenes/          # Menu, Game, Upgrade, GameOver
    ├── entities/        # Player, Bug, TechDebt — one class per file
    ├── systems/         # input (touch + keyboard), spawning, combat, deadline
    ├── upgrades/        # idea.ts, clion.ts, junie.ts
    └── ui/              # HUD, upgrade cards — no move stick
```

`scenes/` wires the frame. `systems/` and `entities/` own the behavior. `ui/` does not change game rules. Mobile move is touch-gesture input in `systems/`, not a drawn controller ([[Controls]], [[Decision-Log|D-011]]).

## Scene flow

`Menu` → `Game` ⇄ `Upgrade` (pause pick) → `GameOver` → submit run.

Live counters and entities: [[Gameplay-Data]].

## Related

- [[System-Overview]]
- [[Gameplay-Loop|Gameplay Loop]]
- [[Gameplay-Data]]
- [[Before-Development]]
- [[Coding-Standards]]
