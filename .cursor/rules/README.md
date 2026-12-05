# Rules

Cursor loads `.mdc` files in this folder. Keep rule docs here too so the team has one place for conventions.

## In force

| Rule | File | What it covers |
|------|------|----------------|
| Cursor AI workspace | `ai-workspace.mdc` | Use `.cursor/` only for skills, rules, and knowledge. Never gitignore it. Follow `parallel-orchestration` for multi-agent work. Run `update-knowledge` when a task finishes. |
| Obsidian knowledge | `obsidian-knowledge.mdc` | Always place docs under `.cursor/knowledge/` using the numbered Obsidian folder map. |
| Worktree identity | `worktree-identity.mdc` | Confirm toplevel and branch before editing. `AgentN` means `agent/agentN`. |
| Docs and MCP | `mcp-and-docs.mdc` | Context7 before library APIs. Playwright for player-visible checks. Other MCPs only when that system is the task. |
| TypeScript | `typescript.mdc` | Client and server app code are TypeScript only (`strict`, ESM). |

## Candidates

Not written yet. Add one only when the team wants it enforced:

1. **Disjoint tasks** — parallel agents get different files. Same-file or dependent work stays on one checkout.
2. **Git safety** — commit and push only when asked. No force-push. Local `main` publishes to `origin/main`.
