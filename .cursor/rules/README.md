# Rules

Cursor loads `.mdc` files in this folder. Keep rule docs here too so the team has one place for conventions.

## In force

| Rule | File | What it covers |
|------|------|----------------|
| Cursor AI workspace | `ai-workspace.mdc` | Use `.cursor/` only for skills, rules, and knowledge. Never gitignore it. Follow `parallel-orchestration` for multi-agent work. |

## Candidates

Not written yet. Add one only when the team wants it enforced:

1. **Worktree identity** — before editing, confirm toplevel and branch. `AgentN` means `agent/agentN`. Do not edit another agent's checkout or `main` unless asked.
2. **Disjoint tasks** — parallel agents get different files. Same-file or dependent work stays on one checkout.
3. **Git safety** — commit and push only when asked. No force-push. Local `main` publishes to `origin/master`.
4. **Record decisions** — when a layout, branch, or workflow choice is settled, add a short note under `.cursor/knowledgement/`.
