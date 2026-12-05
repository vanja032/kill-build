---
tags: [dev, log]
---

# Session Log

Newest first. One entry per completed task or deploy. The `update-knowledge` skill appends it.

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
