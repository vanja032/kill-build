# kill-build

Project workspace for parallel agent development via git worktrees.

## Shared AI assets

Team skills, rules, and knowledge live under [`AI/`](./AI/) (tracked in git — not ignored):

- Skills: [`AI/skills/`](./AI/skills/)
- Rules: [`AI/rules/`](./AI/rules/)
- Knowledgement: [`AI/knowledgement/`](./AI/knowledgement/)

First skill: [parallel-orchestration](./AI/skills/parallel-orchestration/SKILL.md)

## Agent worktrees

Agent checkouts live next to this repo:

- `../Agents/Agent1` (branch `agent/agent1`)
- `../Agents/Agent2` (branch `agent/agent2`)
- `../Agents/Agent3` (branch `agent/agent3`)
- `../Agents/Agent4` (branch `agent/agent4`)
- `../Agents/Agent5` (branch `agent/agent5`)

See [AGENTS_WORKTREES.md](./AGENTS_WORKTREES.md) or the skill above for full setup instructions.
