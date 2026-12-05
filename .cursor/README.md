# Cursor AI workspace

Single shared folder for this project's agent assets. **Do not gitignore `.cursor/`** — the team needs these files after every clone.

```text
.cursor/
  skills/           # Agent Skills (SKILL.md per skill)
  rules/            # Cursor rules (.mdc) + rule docs
  knowledgement/    # Durable domain notes, ADRs, runbooks
```

## Skills

| Skill | Purpose |
|-------|---------|
| [parallel-orchestration](skills/parallel-orchestration/SKILL.md) | Run multiple agents in parallel via git worktrees |

## For agents

1. For parallel agents or worktrees, follow `skills/parallel-orchestration/SKILL.md`.
2. Prefer conventions under `.cursor/` over inventing a new layout.
3. Keep this folder committed and pushed with the rest of the project.
