---
tags: [dev, standards]
---

# Coding Standards

Accepted in [[Decision-Log|D-006]] and [[Decision-Log|D-014]]. Layout: [[Game-Architecture]], [[Backend-Architecture]].

## Language — TypeScript

- **TypeScript only** for application code on client and server (`.ts` files).
- ESM modules. `tsconfig` uses `strict` (including `noImplicitAny`, `strictNullChecks`).
- Do not add new `.js` / `.jsx` / `.mjs` app sources. A config file may be JS only if the tool cannot load TS (document why in the file header).
- Prefer `unknown` + type guards over `any`. If `any` is unavoidable, one-line comment with the reason.
- Public types for runs/stats live in one shared module (or mirrored from one source of truth) — align with [[Gameplay-Data]] and [[API]] (`timeLeft` in JSON, `time_left` in SQLite).
- Phaser and Express APIs: look up current TypeScript usage via Context7 before coding (`mcp-and-docs.mdc`).

## Shape

- Clean: one responsibility per file. Scenes orchestrate. Entities, systems, and routes do the work.
- Modular: small public surface, no circular imports, no “utils” grab-bag.
- Current: Phaser 3, TypeScript, Vite, Express, SQLite, ESM. Do not use Phaser 2 APIs or a second module style.
- No legacy: do not leave the old function, a commented-out block, or a parallel file “just in case.” The change that replaces a behavior deletes the old path.
- No duplication: one module owns each behavior. If client and server would copy a type, share that type. Do not copy a formula into a second file.
- Optimized: keep the spawn, update, and collision paths short. Reuse an object instead of allocating one every frame when that is local and obvious. Do not add a cache, pool, or framework until there is a real cost.

## Security

- The client never opens SQLite and never imports `server/`.
- SQL is parameterized. Queries live in one module next to [[Database]].
- `POST /api/runs` checks `nickname`, `score`, `kills`, `timeLeft`, and `saved`. Reject unexpected types and unbounded numbers. Limit the JSON body size.
- No secrets in the repo. A local SQLite path is fine.
- Booth URL comes from the page host (`window.location`). Do not hardcode a laptop IP.
- Do not use `eval`.

## File header

Every code file starts with a block comment: what it is, and what it is for. Add another comment only where the next reader would otherwise guess wrong (a formula, a timing rule, a security check). Do not restate the next line.

```ts
/**
 * Player — the booth avatar.
 * Moves with dual sticks / WASD+arrows; auto-fires along facing (D-017).
 */
```

## Stack map

- Phaser code stays under `client/src/` as `.ts`.
- Express stays under `server/src/` as `.ts`. One upgrade per file: `idea.ts`, `clion.ts`, `junie.ts`.
- When behavior changes, follow `.cursor/skills/update-knowledge/SKILL.md` before the final reply.
- Tunable game numbers live in one module ([[Decision-Log|D-008]]).

## Related

- [[AI-Agent-Guidelines]]
- [[Testing]]
- [[Game-Architecture]]
- [[Backend-Architecture]]
