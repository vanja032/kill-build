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
├── index.html           # player Phaser game
├── booth.html           # laptop / big-screen host UI (QR)
├── public/assets/       # sprite slots (see [[Asset-Registry]]); Vite serves `/assets/`
├── vite.config.ts       # MPA: main + booth
└── src/
    ├── main.ts          # player boot
    ├── booth.ts         # host page boot (no Phaser)
    ├── game/            # Phaser.Game config
    ├── api/             # relative `/api` fetch helpers (D-007)
    ├── scenes/          # Menu, Game, Upgrade, GameOver
    ├── multiplayer/     # CO-OP / sandbox scene, WS client, interp, metrics (D-023)
    ├── entities/        # Player, Bullet, Bug, TechDebt, JunieDrone
    ├── systems/         # input, spawning, combat, deadline
    ├── upgrades/        # catalog, apply, idea, clion, junie
    ├── config/          # constants, theme, display, asset paths
    ├── audio/           # GameAudio — looping BGM + bullet SFX
    └── ui/              # HUD, HalfScreenPad, ControlsHint, forceLandscape, NicknameInput, FullscreenToggle
```

`scenes/` wires the player frame. Booth host is a separate HTML page. Half-screen pads via `InputSystem` ([[Controls]], [[Decision-Log|D-020]]). Canvas **Scale.NONE** + `forceLandscape` resize (edge-to-edge landscape).

**Live on main:** **MVP complete (0–7)** — player game + independent `/booth` host QR display.

## Scene flow

`Menu` (nick + stats) → `Game` ⇄ `Upgrade` → `GameOver` → auto `POST /api/runs`. QR lives on `/booth` only ([[Decision-Log|D-019]]).

Live counters and entities: [[Gameplay-Data]].

## Related

- [[System-Overview]]
- [[Gameplay-Loop|Gameplay Loop]]
- [[Gameplay-Data]]
- [[Before-Development]]
- [[Coding-Standards]]
