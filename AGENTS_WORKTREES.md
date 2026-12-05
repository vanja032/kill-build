# Parallel agent worktrees setup

Instructions for an AI (or human) to recreate the same multi-agent git worktree layout used by this project.

## Goal

Run multiple Cursor agents in parallel on the same repo without file conflicts by giving each agent its own git worktree and branch.

## Target layout

Assume the main repo lives at:

```text
<PARENT>/kill-build/          # main checkout (branch: main)
<PARENT>/Agents/
  Agent1/                     # branch: agent/agent1
  Agent2/                     # branch: agent/agent2
  Agent3/                     # branch: agent/agent3
  Agent4/                     # branch: agent/agent4
  Agent5/                     # branch: agent/agent5
```

On this machine, `<PARENT>` is `D:\Projects\JetBrains`.

Worktrees must sit **next to** the main repo (sibling `Agents/` folder), **not** inside `kill-build/`.

## Prerequisites

1. The directory must be a git repository.
2. There must be **at least one commit** on `main`. Git cannot create worktrees before `HEAD` exists.
3. If the repo is empty, create a minimal first commit first (for example a `README.md`), then continue.
4. Teammate Cursor / skills setup: `.cursor/knowledge/05-Development/Team-Setup.md`. Recreate the sibling `<PARENT>` layout on each machine. If the Cursor workspace is the **parent** of `kill-build`, run `<PARENT>/link-cursor.ps1` (or `.sh`) — scripts stay **outside** the repo — for a **real** `.cursor` copy; never a symlink.

## Setup steps (PowerShell / Windows)

Run from the main repo root (`kill-build`):

```powershell
# 1. Ensure we are in the main repo
Set-Location <PARENT>\kill-build

# 2. Confirm there is at least one commit
git rev-parse HEAD

# 3. Create the sibling Agents folder
New-Item -ItemType Directory -Path <PARENT>\Agents -Force | Out-Null

# 4. Create five isolated worktrees + branches
git worktree add <PARENT>\Agents\Agent1 -b agent/agent1
git worktree add <PARENT>\Agents\Agent2 -b agent/agent2
git worktree add <PARENT>\Agents\Agent3 -b agent/agent3
git worktree add <PARENT>\Agents\Agent4 -b agent/agent4
git worktree add <PARENT>\Agents\Agent5 -b agent/agent5

# 5. Verify
git worktree list
Get-ChildItem <PARENT>\Agents
```

If a branch already exists and you only need the folder again:

```powershell
git worktree add <PARENT>\Agents\Agent1 agent/agent1
```

## Setup steps (bash / macOS / Linux)

```bash
cd <PARENT>/kill-build
git rev-parse HEAD
mkdir -p <PARENT>/Agents

git worktree add <PARENT>/Agents/Agent1 -b agent/agent1
git worktree add <PARENT>/Agents/Agent2 -b agent/agent2
git worktree add <PARENT>/Agents/Agent3 -b agent/agent3
git worktree add <PARENT>/Agents/Agent4 -b agent/agent4
git worktree add <PARENT>/Agents/Agent5 -b agent/agent5

git worktree list
ls <PARENT>/Agents
```

## How to use with Cursor

1. Keep `<PARENT>/kill-build` as the primary workspace (branch `main`).
2. Open each agent folder as its **own Cursor window**:
   - `<PARENT>/Agents/Agent1`
   - `<PARENT>/Agents/Agent2`
   - `<PARENT>/Agents/Agent3`
   - `<PARENT>/Agents/Agent4`
   - `<PARENT>/Agents/Agent5`
3. Assign one task per agent/window so edits stay isolated.
4. When an agent finishes, follow `.cursor/skills/update-knowledge/SKILL.md` on that branch. Commit only if asked, then merge or open a PR into `main`.

## Adding another agent later

```powershell
# From kill-build
$n = 6   # next agent number
git worktree add <PARENT>\Agents\Agent$n -b agent/agent$n
```

## Removing an agent worktree

```powershell
# From kill-build
git worktree remove <PARENT>\Agents\Agent3
# optional: delete the branch after it is fully merged
git branch -d agent/agent3
```

## Syncing an agent with latest main

```powershell
Set-Location <PARENT>\Agents\Agent1
git fetch origin
git merge main
```

## Rules for AI assistants

- Always create worktrees under `<PARENT>/Agents/AgentN`, never under `kill-build/Agents/`.
- Always use a dedicated branch named `agent/agentN` for `AgentN`.
- Do not create worktrees until the repo has at least one commit.
- Do not force-push or delete other agents' branches unless the user asks.
- After creating or moving worktrees, run `git worktree list` and report the paths to the user.
- Prefer showing this file's paths with the real `<PARENT>` resolved for the current machine.
- When a task is completed or deployed, follow `.cursor/skills/update-knowledge/SKILL.md` on that agent's branch before the final reply.

## Current machine snapshot

| Path | Branch |
|------|--------|
| `D:\Projects\JetBrains\kill-build` | `main` |
| `D:\Projects\JetBrains\Agents\Agent1` | `agent/agent1` |
| `D:\Projects\JetBrains\Agents\Agent2` | `agent/agent2` |
| `D:\Projects\JetBrains\Agents\Agent3` | `agent/agent3` |
| `D:\Projects\JetBrains\Agents\Agent4` | `agent/agent4` |
| `D:\Projects\JetBrains\Agents\Agent5` | `agent/agent5` |
