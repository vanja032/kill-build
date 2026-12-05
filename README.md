# kill-build

KILL//BUILD — booth survival shooter. Shared AI assets, knowledge vault, and (soon) Phaser + Express game code.

## Team setup (read this first)

Full guide: [`.cursor/knowledge/05-Development/Team-Setup.md`](./.cursor/knowledge/05-Development/Team-Setup.md)

1. Clone this repo under a parent folder. Keep [`.cursor/`](./.cursor/) tracked — **do not gitignore it**.
2. Prefer opening **`kill-build`** as the Cursor workspace (skills/rules load from `.cursor/` here).
3. On every machine, recreate the **sibling** layout next to this clone: `Agents/` (optional), and external `link-cursor.ps1` / `link-cursor.sh`. Those helpers stay **outside** this git repo.
4. If you open the **parent** folder, sync a **real copy** of `.cursor` — **never a symlink/junction**:

```powershell
# from <PARENT> (sibling of kill-build), not from inside the repo
.\link-cursor.ps1
.\link-cursor.ps1 -InstallUserSkills
```

```bash
./link-cursor.sh
./link-cursor.sh --install-user-skills
```

Then reload Cursor or start a new chat.

5. Knowledge: open [`.cursor/knowledge/`](./.cursor/knowledge/) as an Obsidian vault → [`00-Home.md`](./.cursor/knowledge/00-Home.md).
6. Parallel agents: [AGENTS_WORKTREES.md](./AGENTS_WORKTREES.md) and [parallel-orchestration](./.cursor/skills/parallel-orchestration/SKILL.md). Worktrees go under `<PARENT>/Agents/`, never under `kill-build/Agents/`.

## Shared AI assets

| Path | Purpose |
|------|---------|
| [`.cursor/skills/`](./.cursor/skills/) | `parallel-orchestration`, `update-knowledge` |
| [`.cursor/rules/`](./.cursor/rules/) | always-on conventions (workspace, knowledge, MCP, worktree identity) |
| [`.cursor/knowledge/`](./.cursor/knowledge/) | Obsidian design + architecture vault |

After a finished task or deploy, follow [update-knowledge](./.cursor/skills/update-knowledge/SKILL.md).

## Agent worktrees

Sibling folders next to this repo:

- `../Agents/Agent1` → `agent/agent1`
- `../Agents/Agent2` → `agent/agent2`
- `../Agents/Agent3` → `agent/agent3`
- `../Agents/Agent4` → `agent/agent4`
- `../Agents/Agent5` → `agent/agent5`

Each Agent window already has `.cursor/` from git. No extra symlink.
