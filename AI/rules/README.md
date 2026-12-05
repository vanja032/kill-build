# AI rules

Team conventions for agents live here as markdown. Cursor-enforced copies may also live in `.cursor/rules/` as `.mdc` files. When both exist, keep them in agreement and treat this folder as the explanation the team reads.

## In force

| Rule | Cursor file | What it covers |
|------|-------------|----------------|
| AI workspace | `.cursor/rules/ai-workspace.mdc` | Use `AI/` for skills, rules, and knowledge. Never gitignore that tree. Follow `parallel-orchestration` for multi-agent work. |

## Candidates

Not written yet. Add one only when the team wants it enforced:

1. **Worktree identity** — before editing, confirm toplevel and branch. `AgentN` means `agent/agentN`. Do not edit another agent's checkout or `main` unless asked.
2. **Disjoint tasks** — parallel agents get different files. Same-file or dependent work stays on one checkout.
3. **Git safety** — commit and push only when asked. No force-push. Local `main` publishes to `origin/master`.
4. **Record decisions** — when a layout, branch, or workflow choice is settled, add a short note under `AI/knowledgement/`.
