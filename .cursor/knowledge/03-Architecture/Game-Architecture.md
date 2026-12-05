---
tags: [architecture, client]
---

# Game Architecture

## Stack

Phaser 3 + **TypeScript** (strict, ESM) + Vite. Placeholders = `Phaser.GameObjects.Rectangle`. App sources are `.ts` only ([[Decision-Log|D-014]]). Monorepo package `@kill-build/client` ([[Decision-Log|D-015]]).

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
    ├── entities/        # Player, Bullet, Bug, TechDebt — one class per file
    ├── systems/         # input (touch + keyboard), spawning, combat, deadline
    ├── upgrades/        # idea.ts, clion.ts, junie.ts
    └── ui/              # HUD, VirtualJoystick, upgrade cards
```

`scenes/` wires the frame. `systems/` and `entities/` own the behavior. Dual sticks live in `ui/VirtualJoystick` and are driven from `InputSystem` ([[Controls]], [[Decision-Log|D-017]]). Canvas is landscape `1280×720`.

**Live on agent/agent1:** Full arena loop MVP-1…4 with D-017 controls — facing-only fire, left aim / right move sticks. Upgrade pause (MVP-5) not wired yet.

## Scene flow

`Menu` → `Game` ⇄ `Upgrade` (pause pick) → `GameOver` → submit run.

Live counters and entities: [[Gameplay-Data]].

## Related

- [[System-Overview]]
- [[Gameplay-Loop|Gameplay Loop]]
- [[Gameplay-Data]]
- [[Before-Development]]
- [[Coding-Standards]]
