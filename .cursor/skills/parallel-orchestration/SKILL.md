---
name: parallel-orchestration
description: >-
  Orchestrate parallel Cursor agents using persistent sibling git worktrees
  under Agents/AgentN on branches agent/agentN. Use when the user asks for
  parallel agents, multi-agent work, git worktrees, Agent folders, or
  several agents editing the same repo without file conflicts.
---

# Parallel orchestration

The team copy is the source of truth. Read it before creating folders, branches, or edits:

[AI/skills/parallel-orchestration/SKILL.md](../../../AI/skills/parallel-orchestration/SKILL.md)

Command details: [AI/skills/parallel-orchestration/reference.md](../../../AI/skills/parallel-orchestration/reference.md)

Until that file is read, do not create worktrees. These constraints already apply:

- Put worktrees in `<PARENT>/Agents/AgentN` on branch `agent/agentN`.
- Never create `kill-build/Agents/`.
- Confirm `git rev-parse --show-toplevel` and `git branch --show-current` before editing.
- A repo with no commits cannot grow a worktree. Commit once, then add worktrees.
- Cursor `/worktree` checkouts are temporary. The team fleet is the sibling `Agents/` folders.
- Do not gitignore `AI/`.
