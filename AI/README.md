# AI workspace

Shared team assets for Cursor agents. **Do not gitignore this folder** — skills, rules, and knowledge must be available to everyone who clones the repo.

```text
AI/
  skills/           # Agent Skills (SKILL.md per skill)
  rules/            # Project guidance / conventions for agents
  knowledgement/    # Durable domain notes, ADRs, runbooks
```

## Skills

| Skill | Purpose |
|-------|---------|
| [parallel-orchestration](skills/parallel-orchestration/SKILL.md) | Run multiple agents in parallel via git worktrees |

## For agents

1. When the user asks for parallel agents, worktrees, or multi-agent orchestration, read and follow `skills/parallel-orchestration/SKILL.md`.
2. Prefer knowledge and rules from this `AI/` tree over inventing new conventions.
3. Keep this folder committed and pushed with the rest of the project.
