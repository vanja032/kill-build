---
tags: [dev, agents]
---

# AI Agent Guidelines

1. Teammate disk layout and skill visibility: [[Team-Setup]]. Treat `.cursor/knowledge/` as the source of truth for design intent.
2. Follow the folder map in [[00-Home|Home]] and rule `obsidian-knowledge.mdc`.
3. Prefer updating an existing note over a second copy outside the vault.
4. Wiki links use the filename: `[[Decision-Log|Decision Log]]`. Do not use `../`.
5. For parallel agents, follow `.cursor/skills/parallel-orchestration/SKILL.md`.
6. Do not invent scope outside [[MVP-Scope|MVP Scope]] unless asked. Do not invent balance numbers (HP, spawn rates, score formula).
7. Settled choices go in [[Decision-Log|Decision Log]]. Open ones go in [[Open-Questions|Open Questions]].
8. Before the final reply of a completed task or deploy, follow `.cursor/skills/update-knowledge/SKILL.md`.
9. Code follows [[Coding-Standards]]: **TypeScript only** ([[Decision-Log|D-014]]), modular, current, secure, no legacy and no duplicated logic, header comment on every code file. Layout is [[Game-Architecture]] and [[Backend-Architecture]].
10. Start from [[Before-Development]]. Library APIs go through Context7. Player-visible changes go through Playwright. Other MCPs only when that system is the task (`mcp-and-docs.mdc`, [[Decision-Log|D-010]]).

## Related

- [[Before-Development]]
- [[Coding-Standards]]
- [[Session-Log]]
- [[00-Home|Home]]
