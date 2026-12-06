---
tags: [dev, log]
---

# Session Log

Newest first. One entry per completed task or deploy. The `update-knowledge` skill appends it.

## 2026-12-06 — Enemy cube labels (; / Bug / Task)

- What shipped: In-cube labels by size — `;` (≤24), `Bug` (≤46), `Task` (larger). Memory Leak upgrades label as it grows. `EnemyCubeLabel` on all enemy types.
- Notes touched: this log.
- Still open: none.

## 2026-12-06 — Heal / explode power path audit

- What shipped: Deep pass on heal/explosion/AoE. Fixed RubyMine double-kill (splash `hurtEnemy` + `applyBulletHit`/`finishKill`); deferred level-up so explode/TeamCity blasts are not truncated mid-AoE; added AoE pulse VFX; HUD shows Toolbox shield as `HP n/m +S`.
- Notes touched: [[Upgrade-System]], this log.
- Still open: GoLand fan vs card copy; heal at full HP has no extra feedback.

## 2026-12-06 — Solo upgrade audit + Toolbox/YouTrack fixes

- What shipped: Audited all 60 unique powers on `main`. Fixed Toolbox heal/shield re-applying on every later pick; YouTrack mark stacks now scale bullet bonus; Air agents refresh fire rate when cooldownMul changes. Added `client/scripts/verify-upgrades.ts`.
- Notes touched: [[Upgrade-System]], this log.
- Still open: GoLand parallel fan is stronger than card copy at ranks 2–3; Qodana step-3 blurb says “take less” but enemies take more (weaken).

## 2026-12-05 — Backup branch + ship polish batch

- What shipped: Committed booth polish (audio, menu ambient, FS layout, GameOver grid, spawn/collision, ice bump) on `main`; tagged snapshot on `backup/booth-event` for further main development.
- Notes touched: this log.

## 2026-12-05 — Looping BGM + bullet SFX

- What shipped: `GameAudio` — loop `background_audio.mp3` after first gesture; `bullet.wav` on each Bullet spawn. Paths in `ASSETS.audio`.
- Notes touched: [[Audio]], [[Asset-Registry]], this log.

## 2026-12-05 — Fix start-of-run approach flicker

- What shipped: Opening wave seeds after controls hint; arena keeps animating under the hint; HP bars sync on POST_UPDATE; camera roundPixels; static arena floors so gfx clear does not flash.
- Notes touched: [[Combat]], [[Art-Direction]], this log.

## 2026-12-05 — Enemy spawn separation

- What shipped: Opening wave spreads around the arena perimeter; later spawns retry edge points to stay ~110px from live enemies so stacked HP bars are rarer and approaches come from different sides.
- Notes touched: [[Combat]], this log.

## 2026-12-05 — GameOver Player line + silent save

- What shipped: Replaced PILOT / SAVED AS with lime `Player {nickname}` under the outcome title; auto-save stays silent unless it errors.
- Notes touched: [[UI-UX]], this log.

## 2026-12-05 — GameOver outcome grid

- What shipped: Game Over backdrop is only a semi-transparent grid — lime on success, red on fail; DOM panel background cleared so the grid shows.
- Notes touched: [[UI-UX]], this log.

## 2026-12-05 — Menu nickname ambient fire loop

- What shipped: `MenuAmbient` behind Menu DOM — player cube drifts, sweeps aim, fires animated bullets into empty space with muzzle sparks + cyan motes.
- Notes touched: [[UI-UX]], [[Art-Direction]], this log.

## 2026-12-05 — Fullscreen right-edge gap fix

- What shipped: On fullscreen enter/exit, clear landscape size lock and remasure; landscape FS host fills `100%` inset; portrait FS still CSS-rotates. Soft-keyboard freeze unchanged. Fixes nickname/tap gap when FS is on.
- Notes touched: [[UI-UX]], [[Controls]], this log.

## 2026-12-05 — Booth UX + realtime failed pilots

- What shipped: Restructured booth (join steps, stat cards, winners); creative dead pilots; SSE `/api/booth/events` so fails fall instantly from top to bottom.
- Notes touched: [[API]], [[UI-UX]], this log.

## 2026-12-05 — Booth graveyard of failed pilots

- What shipped: `GET /api/stats.recentFailed`; booth host drops red X player cubes with nicknames from the top to the bottom near the QR.
- Notes touched: [[API]], [[UI-UX]], this log.

## 2026-12-05 — Auto-save only + slower pacing

- What shipped: Removed GameOver SAVE button (auto-save only); slowed player fire/move, enemy chase speeds, and spawn cadence.
- Notes touched: [[UI-UX]], [[Progression]], this log.

## 2026-12-05 — Post-upgrade tool about panel

- What shipped: After upgrade pick, black center panel with longer JetBrains tool description + OK before resume.
- Notes touched: [[UI-UX]], this log.

## 2026-12-05 — Tips mask over HUD + move/rotate copy

- What shipped: Controls hint z-400 solid black over HP/XP/MENU/FS; copy clarifies left = movement, right = rotation/aim; tap to continue.
- Notes touched: [[UI-UX]], this log.

## 2026-12-05 — Tool purpose + Air/ACP upgrade copy

- What shipped: Short product purpose above each upgrade box; Air chain retitled Coding Agent → ACP Connect → Parallel Agents (same `airAgents` effects).
- Notes touched: [[Upgrade-System]], [[UI-UX]], this log.

## 2026-12-05 — Backdrop FX, kill bursts, upgrade mask

- What shipped: Richer `ArenaBackdrop` (streaks, hubs, pulse rings, dual scans); `KillFx` bursts on all kill paths; upgrade overlay z-400 semi-black mask above HUD.
- Notes touched: [[Art-Direction]], [[UI-UX]], this log.

## 2026-12-05 — Animated arena backdrop

- What shipped: `ArenaBackdrop` — scrolling neon grid, drift blooms, data motes, scan line, corner ticks behind gameplay.
- Notes touched: [[Art-Direction]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Sequential upgrades + enemy diversity

- What shipped: Unique-power upgrade DAG (20 JetBrains products × 3 steps) with official product SVG icons; RunState.acquired; faster level pacing; progressive enemy types; spawn scaling by level/time.
- Notes touched: [[Upgrade-System]], [[Progression]], [[Decision-Log]], [[Asset-Registry]], this log.
- Still open: Q-001–Q-003 (draft balance).

## 2026-12-05 — Controls hint sticks centered in halves

- What shipped: LEFT MOVE / RIGHT AIM joystick graphics sit in the center of each half-screen; START stays in the middle.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Fix MENU / fullscreen + keep official icons

- What shipped: Removed pixel upgrade backups. Official IDEA/CLion/Junie SVGs stay. In-game MENU/fullscreen sit above the canvas; MENU no longer ghost-clicks START RUN (click + arm delay).
- Notes touched: [[Asset-Registry]], [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Try official JetBrains upgrade icons

- What shipped: Active cards use official IDEA / CLion / Junie SVG marks from JetBrains brand storage.
- Notes touched: [[Asset-Registry]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — CC0 upgrade icons from OpenGameArt

- What shipped: Replaced generated tiles with CC0 net icons — IDEA lightbulb (intentions), CLion RAM module (performance), Junie pixel robot (companion). Sources listed in `public/assets/upgrades/SOURCES.txt`.
- Notes touched: [[Asset-Registry]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — 8-bit JetBrains upgrade icons

- What shipped: Live `idea.png` / `clion.png` / `junie.png` under `public/assets/upgrades/`. Upgrade cards show pixel icons. Catalog exposes `icon` paths.
- Notes touched: [[Asset-Registry]], [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — UI is HTML over the canvas

- What shipped: Menu title, HUD, controls hint, upgrade cards, game-over panel, and the in-game MENU button are DOM inside `#game-container`. Arena and sprites stay on the Phaser canvas.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Neon button clicks follow the screen

- What shipped: `NeonButton` hit testing is on the scroll-fixed container. In-game START and MENU receive taps after the camera moves. Checked in the running game.
- Notes touched: this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Neon buttons and clearer labels

- What shipped: Shared `NeonButton` for in-game MENU, controls START, and game-over actions. Menu DOM button reads START RUN. HUD center bar is labeled DEADLINE. Game-over stats use PILOT / KILLS / SCORE / TIME.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Bullet flight animation

- What shipped: Player and Junie shots play an 8-frame loop from `public/assets/sprites/projectiles/bullet/`. Nearest-neighbor filter; sprite still rotates with velocity.
- Notes touched: [[Asset-Registry]], [[Art-Direction]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Junie orbit cube deals contact damage

- What shipped: The orbiting Junie cube damages enemies it overlaps (draft cooldown in `UPGRADES.junie`). Shooting still starts at stack 2.
- Notes touched: [[Junie]], [[Combat]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — QR URL follows the open booth page

- What shipped: Booth page sends `window.location.origin` to `GET /api/booth`. QR and the URL under it use that host and port. Localhost is rewritten to the LAN address on the same port.
- Notes touched: [[API]], [[Local-Deployment]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Bullet sprite

- What shipped: Copied `bullet.png` (16×16 cyan shot) into `client/public/assets/sprites/projectiles/`. `Bullet` is an image with nearest-neighbor filter; it still rotates along velocity. Player and Junie shots share it.
- Notes touched: [[Asset-Registry]], [[Art-Direction]], this log.
- Still open: Q-001–Q-003. Other sprite slots are still empty.

## 2026-12-05 — Vite watch ignore for asset placeholders

- What shipped: `client/vite.config.ts` ignores `**/.gitkeep` so the dev server does not crash with Windows `EBUSY` on empty asset slots.
- Notes touched: this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Public asset folder layout

- What shipped: `client/public/assets/` tree (sprites, arena, upgrades, backgrounds, audio, fonts, ui) plus typed paths in `client/src/config/assets.ts`. PNG slots are empty; rectangles stay the live art.
- Notes touched: [[Asset-Registry]], [[Art-Direction]], this log.
- Still open: Q-001–Q-003. Drop real files into the slots before loading them in Phaser.

## 2026-12-05 — Booth polish: Junie arming, stable visuals, upgrade fit

- What shipped: Player hull+nose in one Container; Junie drone parented to player (no orbit jitter). Junie Lv1 = orbit only; Lv2+ = shoot (`Junie Armed` card). Responsive UpgradeScene (no phone overflow). Menu/GameOver scene-reuse teardown; MENU/`ended` gate. Cyan-only light grid; bullets inherit velocity. Neon booth MVP UX otherwise complete (force landscape, half pads, camera-follow arena, `/booth` QR).
- Notes touched: [[Junie]], [[Upgrade-System]], [[Combat]], [[Player]], [[UI-UX]], [[Testing]], this log.
- Still open: Q-001–Q-003 (draft score/kills/deadline numbers).

## 2026-12-05 — No wrap + smoother move/aim + brighter grid

- What shipped: Removed edge teleport; collide world bounds. Pads use finger-down origin. No body rotation (nose only). Bullets muzzle-offset + faster/clearer. Neon checker grid more visible.
- Notes touched: [[Player]], [[Controls]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Camera-follow large arena

- What shipped: World ~3× viewport; camera `startFollow` keeps player centered; pads use screen-space coords; spawn/bullets use world bounds. Controls unchanged.
- Notes touched: [[Player]], [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Force landscape whole flow

- What shipped: `ensureLandscape` on Menu/Game/Upgrade/GameOver; host class before boot; portrait CSS media query; GameOver landscape layout + resize.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Force landscape on open

- What shipped: `forceLandscape.ts` — CSS rotate when portrait + Phaser pointer remap; `orientation.lock` on Start/FS/first tap.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — UI polish (Playwright audit)

- What shipped: Flush neon frame (no fake letterbox inset); HUD redrawn with Graphics (fixed misaligned bars); responsive menu type + compact nick form; ControlsHint scales to viewport.
- Notes touched: this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Edge-to-edge RESIZE (drop fixed 16:9)

- What shipped: Phaser Scale.RESIZE `100%` parent — arena/UI stretch to viewport edges. Spawn/HUD/pads/arena relayout on resize. `GAME.arenaInset` instead of fixed 1280×720.
- Notes touched: [[UI-UX]], [[Controls]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Player arena edge wrap

- What shipped: Player no longer collides with world bounds; crossing an edge wraps to the opposite side.
- Notes touched: [[Player]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Scale FIT (stop vertical HUD crop)

- What shipped: Switched Phaser scale ENVELOP → FIT. Wide landscape phones were cropping top/bottom so arena/UI fell off-screen.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Neon bit UI pass

- What shipped: Shared `theme.ts` (Press Start 2P / Share Tech Mono, cyan–magenta–lime). Restyled Menu, HUD, ControlsHint, Upgrade, GameOver, DOM nick/fullscreen, booth host; neon strokes on cubes/arena grid.
- Notes touched: [[Art-Direction]], [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Invisible half-screen pads + controls tip

- What shipped: Removed visible joysticks. `HalfScreenPad` steers from each half’s center toward the finger. `ControlsHint` overlay at run start. Removed `VirtualJoystick`.
- Notes touched: [[Controls]], [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — D-020 left move / right aim

- What shipped: Swapped stick roles — left = move, right = facing. Desktop WASD/arrows unchanged. [[Decision-Log|D-020]].
- Notes touched: [[Controls]], [[Decision-Log]], [[UI-UX]], [[MVP-Scope]], [[Task-Board]], [[Roadmap]], [[Before-Development]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Mobile: dual-touch sticks, ENVELOP fill, fullscreen

- What shipped: `activePointers: 4` + per-stick pointer ids; larger sticks; scale ENVELOP + full-page CSS; FULLSCREEN toggle on Menu/Game. Menu Start already DOM.
- Notes touched: [[Controls]], [[UI-UX]], this log.
- Still open: Q-001–Q-003. Retest both thumbs + fullscreen on a real phone (iOS FS may be limited).

## 2026-12-05 — Separate /booth host UI (D-019)

- What shipped: Standalone `booth.html` + `booth.ts` at `/booth` (QR + stats). Player Menu no longer shows QR. Vite MPA + Express `/booth` route. [[Decision-Log|D-019]].
- Notes touched: [[UI-UX]], [[Local-Deployment]], [[API]], [[Game-Architecture]], [[Decision-Log]], README, this log.
- Still open: Q-001–Q-003. Confirm phone scan against `/booth` display before the event.

## 2026-12-05 — MVP complete: MVP-7 booth QR + knowledge sync

- What shipped: `GET /api/booth` (LAN URLs + QR PNG via `qrcode`), Menu `BoothQr`, `npm run booth`, README booth section. [[Decision-Log|D-018]] nickname on Menu. Knowledge vault aligned to MVP 0–7.
- Notes touched: [[Task-Board]], [[Roadmap]], [[Local-Deployment]], [[API]], [[Game-Architecture]], [[UI-UX]], [[Testing]], [[Decision-Log]], [[Gameplay-Loop]], [[Asset-Registry]], [[Before-Development]], README, this log.
- Still open: Q-001–Q-003 (balance). Stretch S-1…S-4 backlog.

## 2026-12-05 — Nickname on Menu (not GameOver)

- What shipped: DOM nickname lives on Menu; Start requires 1–16 chars; stored in registry + localStorage. GameOver shows nick and auto-saves the run (manual SAVE RUN still available).
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003. Next: MVP-7 QR → phone on local network.

## 2026-12-05 — MVP-6 save run + menu stats

- What shipped: Client `api/client` posts `RunSubmit` and loads stats. GameOver nickname DOM input + SAVE RUN. Menu shows totalSaved + highScore. Server routes already existed; verified via Vite `/api` proxy.
- Notes touched: [[Task-Board]], [[Roadmap]], [[UI-UX]], [[API]], [[Game-Architecture]], [[Testing]], this log.
- Still open: Q-001–Q-003. Next: MVP-7 QR → phone on local network.

## 2026-12-05 — MVP-5 upgrade pick (IDEA / CLion / Junie)

- What shipped: Level-up pauses Game and launches UpgradeScene with 3 product cards. `upgrades/*` apply stacks (max 3): IDEA pierce, CLion fire rate + move speed, Junie orbiting drone. Combat reads pierce/fireRate; bullets skip already-hit targets.
- Notes touched: [[Task-Board]], [[Roadmap]], [[Upgrade-System]], [[Combat]], [[Game-Architecture]], [[Testing]], [[UI-UX]], this log.
- Still open: Q-001–Q-003. Next: MVP-6 persist runs + stats.

## 2026-12-05 — Per-enemy floating HP bars

- What shipped: Shared `ui/EnemyHealthBar` on Bug and TechDebt. Bars track position each chase tick and refresh fill on bullet hit; destroy with the enemy.
- Notes touched: [[UI-UX]], [[Bug]], [[Tech-Debt]], [[Game-Architecture]], this log.
- Still open: Q-001–Q-003. Next: Wave D (MVP-5 upgrades).

## 2026-12-05 — Sync Agent1 → main; retire Wave stubs

- What shipped: Agent1 is source of truth for MVP-1…4 + D-017. `playwright-visual/` gitignored. Agent2–5 stub trees cleaned and fast-forwarded to `main` after merge.
- Notes touched: this log, `.gitignore`.
- Still open: Q-001–Q-003. Next: Wave D (MVP-5 upgrades).

## 2026-12-05 — HUD bars + GameOver/Menu overlap fix

- What shipped: Health bar left + XP bar right on Hud. Menu/GameOver use opaque full-screen backdrops and stop sibling scenes so BUILD FAILED / DEADLINE SAVED no longer overlay KILL//BUILD.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — D-017 landscape + dual sticks + facing fire

- What shipped: Canvas `1280×720`. Left virtual stick aims/faces; right stick moves. Desktop WASD move + arrow aim. Auto-fire only along facing (`CombatSystem`). Yellow facing tip on player. [[Decision-Log|D-017]] supersedes D-011.
- Notes touched: [[Controls]], [[Combat]], [[Player]], [[UI-UX]], [[MVP-Scope]], [[Task-Board]], [[Roadmap]], [[Testing]], [[Game-Architecture]], [[Decision-Log]], this log.
- Still open: Q-001–Q-003. Next: Wave D upgrades; commit/merge when asked.

## 2026-12-05 — Wave C: MVP-3 + MVP-4 on Agent1

- What shipped: Live Bug/TechDebt spawn + chase, bullet/contact collisions, Hud + 120s RunTimer, win (`DEADLINE SAVED`) / lose (`BUILD FAILED`) → GameOver. Playwright: enemies spawn, kills fill bar, forced win/lose screens. Gate 0 commit/merge still deferred until asked. Agents 2–3 polishing spawn/collision on their branches in parallel.
- Notes touched: [[Task-Board]] (MVP-3/4 done), [[Roadmap]], [[Testing]], [[Game-Architecture]], this log.
- Still open: Q-001–Q-003. Next: Wave D (MVP-5 upgrades). Ask to commit/merge agent branches when ready.

## 2026-12-05 — MVP-1 + MVP-2 on Agent1; Wave B parallel

- What shipped: Playwright-verified movement (WASD/arrows) and auto-shoot (`CombatSystem` + `Bullet`) at `TargetDummy` stand-ins until real enemy spawn merges. `__killBuildGame` test hook. Wave B running on Agent2 spawn/chase, Agent3 collision helpers, Agent4 timer/Hud, Agent5 progression — disjoint files.
- Notes touched: [[Task-Board]] (MVP-1/2 done), [[Roadmap]], [[Game-Architecture]], [[Testing]], [[Combat]], this log.
- Still open: Q-001–Q-003. Merge Wave A/B agent branches into `main` when asked. MVP-3 replaces dummies with Bug/TechDebt spawn.

## 2026-12-05 — Wave A: MVP-1 movement (Agent1)

- What shipped: Player entity + InputSystem (WASD/arrows + touch swipe L/R/U/D, no stick). GameScene moves the player. Typecheck clean on agent/agent1.
- Notes touched: [[Task-Board]] (MVP-1 doing), this log. Parallel stubs on Agent2–5 (enemies, combat, Hud, scoring) are separate branches.
- Still open: Q-001–Q-003. Next: merge Agent1 → main, then Wave B wire-up.

## 2026-12-05 — MVP-0 scaffold + agent fleet sync

- What shipped: npm workspaces monorepo (`shared` / `client` / `server`). Menu loads in Playwright at :5173. Express `/api/stats` on :3000. SQLite via `node:sqlite` (D-016). Agents 1–5 merged to current `main`. Draft constants in `client/src/config/constants.ts`.
- Notes touched: [[Task-Board]], [[Roadmap]], [[Decision-Log]] (D-015, D-016), [[Database]], [[Backend-Architecture]], [[Game-Architecture]], README, this log.
- Still open: Q-001, Q-002, Q-003 (draft values in constants). Next: parallel Agent hand-off for MVP-1…3.

## 2026-12-05 — TypeScript only (D-014)

- What shipped: [[Decision-Log|D-014]] — client and server application code are TypeScript only (`strict`, ESM, `.ts`). Rule `typescript.mdc`. Updated [[Coding-Standards]], architecture notes, and agent guidelines.
- Notes touched: [[Decision-Log]], [[Coding-Standards]], [[Before-Development]], [[System-Overview]], [[Game-Architecture]], [[Backend-Architecture]], [[AI-Agent-Guidelines]], this log.
- Still open: Q-001, Q-002, Q-003.

## 2026-12-05 — Default branch is main only

- What shipped: Local `main` tracks `origin/main`. Docs no longer say `origin/master`. Remote `master` left for the user to delete by hand after setting GitHub default to `main`.
- Notes touched: parallel-orchestration skill/reference, worktree-identity, rules README, this log.
- Still open: Q-001, Q-002, Q-003.

## 2026-12-05 — Root audit + gameplay data

- What shipped: Audited `<PARENT>` — keep `kill-build`, `Agents/`, external `link-cursor.*`, parent `.cursor` only if parent workspace is used; `.idea` is local IDE only. No in-repo scripts folder. Defined [[Gameplay-Data]] (`RunState`, `RunSubmit`, optional events) as [[Decision-Log|D-013]].
- Notes touched: [[Team-Setup]], [[Gameplay-Data]], [[Decision-Log]], [[Game-Architecture]], [[System-Overview]], [[Database]], [[Gameplay-Loop]], [[00-Home]], this log.
- Still open: Q-001, Q-002, Q-003. Agent branches are behind `main` until merged — not deleted.

## 2026-12-05 — Team setup; scripts stay outside repo

- What shipped: [[Team-Setup]] and [[Decision-Log|D-012]] — every environment recreates sibling `<PARENT>` layout. `link-cursor.ps1` / `.sh` live **next to** `kill-build`, not inside git. Real copy for parent `.cursor`; no symlink. In-repo `scripts/link-cursor*` removed.
- Notes touched: [[Team-Setup]], [[Decision-Log]], [[Before-Development]], READMEs, AGENTS_WORKTREES, parallel-orchestration reference, this log.
- Still open: Q-001, Q-002, Q-003.

## 2026-12-05 — Mobile touch move, no stick

- What shipped: [[Decision-Log|D-011]] — mobile web moves by finger drag/swipe mapped to left/right/up/down. No on-screen joystick. Desktop stays WASD/arrows. Updated [[Controls]], [[UI-UX]], MVP-1, and related notes. Removed the planned joystick asset.
- Notes touched: [[Decision-Log]], [[Controls]], [[UI-UX]], [[Asset-Registry]], [[Game-Architecture]], [[MVP-Scope]], [[Project-Goals]], [[Roadmap]], [[Task-Board]], [[Gameplay-Loop]], [[Testing]], [[Coding-Standards]], this log.
- Still open: Q-001, Q-002, Q-003. Exact swipe dead-zone / release-to-stop tuning stays in the input constants module when coded.

## 2026-12-05 — Pre-development pass

- What shipped: Reviewed the repo. It still has no `client/` or `server/`. Added [[Before-Development]], MVP-0, and decisions D-007 (one origin), D-008 (one constants module), D-009 (API JSON), D-010 (Context7, Playwright, other MCPs). Closed Q-004. Added rule `mcp-and-docs.mdc` and a root `.gitignore`.
- Notes touched: [[Before-Development]], [[Decision-Log]], [[Open-Questions]], [[API]], [[Database]], [[Local-Deployment]], [[Game-Architecture]], [[Testing]], [[Task-Board]], [[Roadmap]], [[Coding-Standards]], [[AI-Agent-Guidelines]], [[00-Home]], this log.
- Still open: Q-001 score formula, Q-002 kills per level, Q-003 bar fill per kill. D-005 JSON file is still not created.

## 2026-12-05 — Code shape and content config

- What shipped: Recorded [[Decision-Log|D-006]] (clean, modular, secure, current code; header comment on every file) in [[Coding-Standards]], [[Game-Architecture]], and [[Backend-Architecture]]. Recorded [[Decision-Log|D-005]]: one JSON will later hold enemies, spawn points, and other variations. That JSON is not created. D-005 is the only note for it.
- Notes touched: [[Decision-Log]], [[Coding-Standards]], [[Game-Architecture]], [[Backend-Architecture]], [[AI-Agent-Guidelines]], [[System-Overview]], this log.
- Still open: Q-001 scoring formula, Q-002 kills per level, Q-003 bar fill per kill, Q-004 API host. D-005 schema, path, and loader are unset on purpose.

## 2026-12-05 — Knowledge vault pass

- What shipped: Wiki links now use filenames (`[[File-Name|Label]]`). Added the `update-knowledge` skill and called it from the end of `parallel-orchestration`. Added a worktree identity rule and a small Obsidian vault config.
- Notes touched: vault links, this log, [[Decision-Log]], [[Task-Board]], [[Roadmap]], [[00-Home]], [[AI-Agent-Guidelines]], [[Coding-Standards]].
- Still open: Q-001 scoring formula, Q-002 kills per level, Q-003 bar fill per kill, Q-004 API host.
