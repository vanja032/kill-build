# kill-build

Project workspace for parallel agent development via git worktrees.

## Shared AI assets

Everything for agents lives under [`.cursor/`](./.cursor/) (tracked in git — not ignored):

- Skills: [`.cursor/skills/`](./.cursor/skills/)
- Rules: [`.cursor/rules/`](./.cursor/rules/)
- Knowledgement: [`.cursor/knowledgement/`](./.cursor/knowledgement/)

First skill: [parallel-orchestration](./.cursor/skills/parallel-orchestration/SKILL.md)

## Agent worktrees

Agent checkouts live next to this repo:

- `../Agents/Agent1` (branch `agent/agent1`)
- `../Agents/Agent2` (branch `agent/agent2`)
- `../Agents/Agent3` (branch `agent/agent3`)
- `../Agents/Agent4` (branch `agent/agent4`)
- `../Agents/Agent5` (branch `agent/agent5`)

See [AGENTS_WORKTREES.md](./AGENTS_WORKTREES.md) or the skill above for full setup instructions.
