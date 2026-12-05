---
tags: [dev, readiness]
---

# Before Development

**MVP 0–7 is complete.** npm workspaces with `shared/`, `client/`, `server/`. Stretch work follows [[Task-Board]] backlog (S-1…). Booth host: `npm run booth` ([[Local-Deployment]]).

New teammates: follow [[Team-Setup]] first (sibling `<PARENT>` layout, external `link-cursor` outside the repo, no symlink for parent `.cursor`, MCP, Agents).

## Already decided

- [[Decision-Log|D-006]] — modular, current, secure code. Header comment on every code file. No legacy path and no duplicated logic.
- [[Decision-Log|D-007]] — one origin for the page and `/api`.
- [[Decision-Log|D-008]] — tunable numbers live in one module until the JSON from [[Decision-Log|D-005]] is requested.
- [[Decision-Log|D-009]] — run and stats JSON contract.
- [[Decision-Log|D-010]] — Context7, Playwright, and other MCPs.
- [[Decision-Log|D-017]] / [[Decision-Log|D-020]] — landscape `1280×720`; left stick move, right stick aim; facing-only auto-fire. (D-011 superseded.)
- [[Decision-Log|D-013]] — live [[Gameplay-Data|RunState]] on client; persist only finished [[API|RunSubmit]].
- [[Decision-Log|D-014]] — **TypeScript only** for client and server app code (`strict`, ESM). Rule `typescript.mdc`.
- Physics is Phaser Arcade. Matter is out of scope. Placeholders stay rectangles ([[Art-Direction]]).

## Still open on purpose

[[Open-Questions]]: score formula (Q-001), kills per level (Q-002), bar fill per kill (Q-003). Code reads those from the single constants module. Do not spread guessed numbers through scenes. When a playtest locks a number, write it back into the matching design note and the decision log.

D-005 stays a decision only. Bug and Tech Debt ship as entity modules first. Do not add the JSON file until a task asks for it.

## Skeleton (MVP-0)

1. Look up Phaser and Express with Context7, then scaffold the client with the current official command (`npm create @phaserjs/game@latest` on the docs checked 2026-12-05). Fit the result into [[Game-Architecture]]. Do not keep a second sample scene.
2. Add `server/` from [[Backend-Architecture]]. `express.json()` keeps the documented default body limit (100kb). A run payload is smaller than that.
3. TypeScript only on both packages (`strict`, ESM, `.ts`). Header comment on every code file. No new JS app modules.
4. Ignore `node_modules/`, `dist/`, `*.sqlite`, `.env`, Playwright output. Commit `.cursor/`. Never commit MCP tokens.
5. Dev and booth both call relative `/api/...` ([[Local-Deployment]]).
6. Playwright can open the menu. Then start MVP-1.

The SQLite binding is chosen in that same scaffold, after a Context7 lookup for the installed Node version. One module, `server/src/db/`. Not Postgres.

## Done means

- The change matches the knowledge note for that behavior.
- `tsc` is clean.
- A player-visible change was exercised with Playwright, or the reply says the browser was not run.
- `.cursor/skills/update-knowledge/SKILL.md` has been followed.

## Related

- [[Coding-Standards]]
- [[Testing]]
- [[API]]
- [[Roadmap]]
