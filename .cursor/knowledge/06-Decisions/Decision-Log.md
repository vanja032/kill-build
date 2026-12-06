---
tags: [decisions, adr]
---

# Decision Log

Use [[Decision-Template|Decision Template]] for new entries. Newest first.

## D-024 — MP upgrades: gated pool, non-pause UI

- **Date:** 2026-12-06
- **Status:** accepted
- **Context:** Solo pauses on level-up; co-op must keep the shared room running. Full 20-product Solo pool is not all simulated on the server yet.
- **Decision:** MP pool grows only when powers are **server-simulated**. Now includes the **full Solo 20-product set**. `UPGRADE_AVAILABLE` to the leveling player; non-blocking strip; 8s timeout auto-pick.
- **Why:** Keeps co-op smooth and avoids shipping client-only powers that the sim cannot honor.
- **Consequences:** [[Upgrade-System]], [[Room-Lifecycle]], [[Network-Protocol]], `MatchSimulation`, `MpUpgradeOverlay`.

## D-023 — Server-authoritative multiplayer rebuild

- **Date:** 2026-12-06
- **Status:** accepted
- **Context:** Prior multiplayer attempts stuttered; tip `5e3aff8` is stable singleplayer only. Booth needs smooth co-op on LAN phones.
- **Decision:** Rebuild on `multiplayer` with server-authoritative fixed-tick sim (30 Hz), snapshots (20 Hz), client interpolation (~120 ms), same-origin `/ws` via `ws`. Fixed arena 2400×1400. Menu **CO-OP** / **MP SANDBOX** vs **SOLO** (unchanged `GameScene`). Prediction off until measured. JSON protocol baseline; binary later if needed. Performance sandbox gates full combat integration.
- **Why:** Separates render from network; avoids Phaser-on-server and viewport-sized world desync; measures before optimizing.
- **Consequences:** [[Multiplayer-Overview]], [[Multiplayer-Architecture]], [[Network-Protocol]], [[Performance-Strategy]], [[Implementation-Roadmap]].

## D-022 — Sequential unique powers (no stacks)

- **Date:** 2026-12-05
- **Status:** accepted
- **Context:** Stacking the same product three times felt repetitive; booth wants meaningful build variety across JetBrains tools.
- **Decision:** Each upgrade is a **unique power id** with prerequisites. No per-product 0–3 stacks. Cards use **official JetBrains product SVG icons**. Eligible pool filters acquired + unmet prereqs; up to 3 cards. Supersedes stack behavior from [[Decision-Log|D-021]] (Junie still unlocks orbit → shoot → multi as three unique ids).
- **Why:** Unique builds, clearer booth education, room for 20 product lines.
- **Consequences:** [[Upgrade-System]], [[Progression]], [[Gameplay-Data]], `defs.ts` / `pool.ts` / `powers.ts`.

## D-021 — Junie Lv1 companion, Lv2+ armed

- **Date:** 2026-12-05
- **Status:** accepted
- **Context:** First Junie pick spawning a shooting drone felt strong and made the orbit cube read as “already a gun.” Wanted a clear second step that only matters after the companion exists.
- **Decision:** **Junie stack 1** = orbiting companion, **no fire**. **Stack ≥ 2** = drone auto-shoots (card becomes **Junie Armed** when stack is 1). Stack 3 speeds fire rate. Same `UpgradeId: 'junie'`.
- **Why:** Teaches the product in two beats; arming is gated on already owning the cube.
- **Consequences:** [[Junie]], [[Upgrade-System]], [[Combat]], `junieCanShoot`, `upgradeCardsForRun`.

## D-020 — Left stick move, right stick aim

- **Date:** 2026-12-05
- **Status:** accepted
- **Context:** Playtest preferred conventional twin-stick: move with the left thumb, aim with the right.
- **Decision:** **Left** virtual stick = move; **right** = facing / aim. Desktop unchanged: WASD move, arrows aim. Facing-only auto-fire stays.
- **Why:** Matches common shooter muscle memory on landscape phones.
- **Consequences:** Updates stick sides from [[Decision-Log|D-017]]. [[Controls]], `InputSystem`, MVP-1 wording.

## D-019 — Separate booth host UI vs player game

- **Date:** 2026-12-05
- **Status:** accepted
- **Context:** QR on the player Menu cluttered phones and mixed host/player roles.
- **Decision:** Laptop / TV uses **`/booth`** (`booth.html` + `booth.ts`) for brand + QR + stats. Phones open **`/`** (Phaser). QR encodes the player root URL, not `/booth`.
- **Why:** One clear scan target on the big screen; player UI stays for play only.
- **Consequences:** [[Local-Deployment]], [[UI-UX]], Vite MPA input, Express `/booth` route. Removed Menu `BoothQr`.

## D-018 — Nickname on Menu before start

- **Date:** 2026-12-05
- **Status:** accepted
- **Context:** End-of-run nickname slowed the booth hand-off and felt like a form after the climax.
- **Decision:** Nickname is entered on **Menu** (required to start). GameOver auto-saves with that nick (`registry` + `localStorage`). No nickname field on GameOver.
- **Why:** Faster queue; nick ready before the run.
- **Consequences:** [[UI-UX]], `MenuScene`, `NicknameInput`, `GameOverScene`.

## D-017 — Landscape + dual sticks; shoot along facing

- **Date:** 2026-12-05
- **Status:** accepted (stick sides updated by [[Decision-Log|D-020]])
- **Context:** Booth play needs a horizontal phone layout. D-011 (swipe-only, no on-screen stick, omni auto-aim) no longer matches the desired feel.
- **Decision:** Game canvas is **landscape** `1280×720`. Dual virtual sticks + facing-only auto-fire. Original stick mapping was left=aim / right=move; **D-020** swapped to left=move / right=aim. Desktop: WASD move, arrow keys aim.
- **Why:** Twin-stick readability on phones held sideways; aim and move are independent.
- **Consequences:** Supersedes D-011. [[Controls]], [[Combat]], [[UI-UX]], [[Player]], MVP-1 wording, `VirtualJoystick`, `InputSystem`, `CombatSystem`. D-011 kept in the log as historical.

## D-016 — SQLite via node:sqlite

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** Server persistence uses Node’s built-in `node:sqlite` (`DatabaseSync`). `better-sqlite3` is not used (native build failed on Node 26 / Windows).
- **Why:** Booth laptop must install without a native compile step.
- **Consequences:** [[Database]] / `server/src/db/index.ts`.

## D-015 — npm workspaces monorepo

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** Repo is an npm workspaces monorepo: `shared/`, `client/`, `server/`. Shared run/API types live in `@kill-build/shared`. Dev: Vite on 5173 proxies `/api` to Express on 3000. Booth: Express serves `client/dist` on 3000.
- **Why:** Same-origin API (D-007) and one typed contract (D-014).
- **Consequences:** Root `npm run dev` / `npm run build`.

## D-014 — TypeScript only

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** All application code for client and server is **TypeScript** (`.ts`), ESM, with `strict` compiler options. Shared run/API shapes use TypeScript types ([[Gameplay-Data]], [[API]]). Do not introduce new JavaScript app modules. Tooling config files may be JS only when the tool requires it.
- **Why:** One typed stack for Phaser and Express; fewer runtime surprises at the booth.
- **Consequences:** Rule `typescript.mdc`. Scaffold and MVP work stay in TS. Details in [[Coding-Standards]].

## D-013 — Gameplay tracking data

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** One live `RunState` on the client tracks phase, timer, deadline fill, player, kills, upgrades, enemies, and bullets. Finished runs become `RunSubmit` for [[API]]. Optional in-memory `GameplayEvent` list is not persisted in MVP. Shapes live in [[Gameplay-Data]].
- **Why:** Systems need one place to read counters instead of duplicated fields on scenes.
- **Consequences:** Persist only the finished run row ([[Database]]). Do not invent extra SQLite tables for mid-run events until asked.

## D-012 — Team setup: sibling layout, scripts outside the repo

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** Every environment recreates `<PARENT>/kill-build` plus sibling `Agents/` (optional) and sibling `link-cursor.ps1` / `link-cursor.sh`. Those helpers stay **outside** the git repo. Parent `<PARENT>/.cursor` is a **real file copy** of `kill-build/.cursor`. Junctions and symlinks are forbidden for that path. Optional `-InstallUserSkills` copies skills into the user skills folder as real files. Opening `kill-build` alone needs no sync. Guide: [[Team-Setup]].
- **Why:** Cursor `realpath()` drops parent skills when `.cursor` is only a link; external sync scripts must not pollute the main project tree.
- **Consequences:** Document the parent layout in knowledge/READMEs. Re-run `link-cursor` after pulls that change `.cursor/` when using the parent workspace.

## D-011 — Mobile move by touch gesture, no on-screen stick

- **Date:** 2026-12-05
- **Status:** superseded (by [[Decision-Log|D-017]])
- **Context:** Earlier booth notes described a virtual left-thumb joystick. That is rejected for this project.
- **Decision:** On mobile web, the player moves by detecting finger drag / swipe on the play surface and mapping it to left, right, up, or down. There is no on-screen joystick, D-pad, or other move controller. Desktop stays WASD / arrows. Shooting stays automatic.
- **Why:** Full-screen booth play without covering the arena with a stick widget.
- **Consequences:** Superseded by D-017 (landscape dual sticks + facing-only fire).

## D-010 — Context7, Playwright, and other MCPs

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** Context7 is required before using or stating a library API. Playwright MCP (`npx @playwright/mcp@latest`) verifies player-visible changes when that namespace is loaded. Other MCPs are used only when the task needs that system. JetBrains IDE actions use `jetbrains_air_ide`. Game data stays in SQLite. Tokens stay in the local MCP config, never in the repo.
- **Why:** Library docs go stale, and a booth game has to be proven in a browser.
- **Consequences:** Rule `mcp-and-docs.mdc`. If Playwright is not connected, the reply says the UI was not verified.

## D-009 — Run and stats JSON

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** JSON in the API is camelCase. `POST /api/runs` accepts `nickname` (trimmed, 1–16 chars, no control characters), `score` and `kills` (integers ≥ 0), `timeLeft` (integer 0–120), and `saved` (boolean). Success is `201` with `{ "id" }`. A bad body is `400` with `{ "error" }`. The column stays `time_left`. `GET /api/stats` returns `totalSaved`, `highScore` (`{ nickname, score }` or `null`), and `top10` (array of `{ nickname, score, saved }`, empty until the stretch UI needs it).
- **Why:** Client and server can be built in parallel against one contract.
- **Consequences:** Written in [[API]] and [[Database]]. `express.json()` stays at the documented 100kb default.

## D-008 — One module for tunable numbers

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** HP, speeds, damage, fire rate, kills per level, and deadline-bar fill live in one client module. They move into the D-005 JSON only when that task is requested. Playtest values are written back to the design notes. They are not copied into scenes.
- **Why:** Q-002 and Q-003 are still open, and the code still needs one place to read them.
- **Consequences:** [[Before-Development]]. Q-001, Q-002, and Q-003 stay open.

## D-007 — One origin for the booth

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** The phone loads the game and calls `/api` on the same origin. The booth server listens on all interfaces and serves the built client plus the API. Dev uses that same relative `/api` path. Closes Q-004.
- **Why:** The QR code is one URL. A second host breaks phones on booth Wi-Fi.
- **Consequences:** [[Local-Deployment]]. No hardcoded laptop IP in source.

## D-006 — Codebase shape

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** Client and server stay clean, modular, secure, and current. No legacy paths and no duplicated logic. Each code file starts with a header comment. Rules live in [[Coding-Standards]]. Layout lives in [[Game-Architecture]] and [[Backend-Architecture]].
- **Why:** New work should extend one structure instead of leaving a second copy beside it.
- **Consequences:** A change that replaces a behavior also deletes the old path in the same edit.

## D-005 — One JSON for enemies and spawns

- **Date:** 2026-12-05
- **Status:** accepted
- **Context:** Extra enemy types and spawn patterns should be data, not a new hardcoded path each time.
- **Decision:** One JSON config will own enemies, spawn points, and the other variation data. A new variation is a new entry in that file. The file, the schema, and the loader are not created yet. Until a later task asks for them, this decision is the only record. Do not add the JSON or describe its fields in other notes.
- **Why:** Content can grow by editing config instead of copying code.
- **Consequences:** Schema, path, and load time stay unset on purpose.

## D-004 — Wiki link shape

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** Vault links use the filename: `[[File-Name|Label]]`. No `../`.
- **Why:** Obsidian does not resolve `../` wiki links reliably.

## D-003 — Update knowledge when a task finishes

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** After every completed task or deploy, follow `.cursor/skills/update-knowledge/SKILL.md` and prepend `05-Development/Session-Log.md`. Parallel orchestration ends with that skill.
- **Why:** Design notes were drifting from what agents shipped.
- **Consequences:** `Task-Board.md`, `Roadmap.md`, and `Session-Log.md` are shared. Each agent updates only the notes its task changed, plus one session entry.

## D-001 — Knowledge vault location

- **Date:** 2026-12-05
- **Status:** accepted
- **Decision:** Durable docs live in `.cursor/knowledge/` (Obsidian structure). Renamed from `knowledgement`.
- **Why:** Single shared AI workspace under `.cursor/`; Obsidian-friendly numbered folders.

## D-002 — Placeholder art

- **Date:** (from project desc)
- **Status:** accepted
- **Decision:** MVP uses colored rectangles/cubes, not sprites.
- **Why:** Ship booth demo fast; sprites are stretch.
