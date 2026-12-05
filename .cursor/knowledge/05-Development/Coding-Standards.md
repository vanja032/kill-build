---
tags: [dev, standards]
---

# Coding Standards

Accepted in [[Decision-Log|D-006]]. Layout: [[Game-Architecture]], [[Backend-Architecture]].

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
- `POST /api/runs` checks `nickname`, `score`, `kills`, `time_left`, and `saved`. Reject unexpected types and unbounded numbers. Limit the JSON body size.
- No secrets in the repo. A local SQLite path is fine.
- Booth URL comes from the page host (`window.location`). Do not hardcode a laptop IP.
- Do not use `eval`. Do not use `any` unless a one-line comment says why.

## File header

Every code file starts with a block comment: what it is, and what it is for. Add another comment only where the next reader would otherwise guess wrong (a formula, a timing rule, a security check). Do not restate the next line.

```ts
/**
 * Player — the booth avatar.
 * Moves from touch swipe or keyboard and auto-shoots the nearest enemy.
 */
```

## Stack map

- Phaser code stays under `client/src/`.
- Express stays under `server/src/`. One upgrade per file: `idea.ts`, `clion.ts`, `junie.ts`.
- When behavior changes, follow `.cursor/skills/update-knowledge/SKILL.md` before the final reply.
- Before using a library API, follow `mcp-and-docs.mdc` (Context7). Tunable game numbers live in one module ([[Decision-Log|D-008]]).

## Related

- [[AI-Agent-Guidelines]]
- [[Testing]]
- [[Game-Architecture]]
- [[Backend-Architecture]]
