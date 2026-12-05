---
name: parallel-orchestration
description: >-
  Orchestrate parallel Cursor agents using persistent sibling git worktrees
  under Agents/AgentN on branches agent/agentN. Use when the user asks for
  parallel agents, multi-agent work, git worktrees, Agent folders, or
  several agents editing the same repo without file conflicts.
---

# Parallel orchestration

Give each parallel agent its own git worktree and branch, as a **sibling** of the main checkout. Worktrees stop agents from overwriting each other's files. They do not stop merge conflicts — assign disjoint files.

## When to use it

Use this when two or more agents will edit the repo at the same time.

Stay on a single checkout when:

- The tasks edit the same files
- A later task needs the earlier task's uncommitted result
- The user asked for one change

## Two kinds of worktrees

| Kind | Location | Lifetime |
|------|----------|----------|
| Team fleet | `<PARENT>/Agents/AgentN` | Persistent. Open each folder as its own Cursor window. |
| Cursor session | Agents Window worktree, `/worktree`, `/best-of-n` | Temporary. Cursor may delete older ones. Do not put the team fleet there. |

## Layout

```text
<PARENT>/kill-build/     # main checkout, branch main
<PARENT>/Agents/
  Agent1/                # branch agent/agent1
  AgentN/                # branch agent/agentN
```

- Worktrees belong in `<PARENT>/Agents/`, never in `kill-build/Agents/`.
- `<PARENT>` is the parent of the main repo. On this machine that is `D:/Projects/JetBrains`.
- This repo's fleet is Agent1–Agent5. Add more only when the user asks.
- `.cursor/` stays tracked. Do not gitignore it. Worktree folders sit outside the repo, so they are not commits.

## Before any edit

```powershell
git rev-parse --show-toplevel
git branch --show-current
```

Continue only when the toplevel is the intended folder and the branch matches it (`AgentN` → `agent/agentN`, main checkout → `main`).

## Create or repair

From `kill-build`. If `git rev-parse HEAD` fails, make one minimal commit first. `git worktree add` cannot run on a repo with no commits.

```powershell
git rev-parse HEAD
git worktree list
git branch --list "agent/*"

$parent = (Resolve-Path ..).Path
New-Item -ItemType Directory -Path "$parent\Agents" -Force | Out-Null

# First time (branch does not exist):
git worktree add "$parent\Agents\Agent1" -b agent/agent1

# Branch already exists, folder is missing:
git worktree add "$parent\Agents\Agent1" agent/agent1
```

Repeat for each missing agent. Then:

```powershell
git worktree list
Get-ChildItem "$parent\Agents"
```

Report the absolute paths. If `main` has moved since a worktree was created, that worktree does not update by itself.

## Hand-off to each agent window

Tell the user to open `<PARENT>/Agents/AgentN` in its own Cursor window, with:

- Absolute path and branch `agent/agentN`
- One task
- The files that agent owns
- Instruction to leave every other Agent folder and `main` untouched
- When the task is done, follow `.cursor/skills/update-knowledge/SKILL.md` before stopping

## Finish and sync

- Before calling the task done, follow `.cursor/skills/update-knowledge/SKILL.md` on that agent's branch.
- Commit only on that agent's branch, and only when the user asks.
- Bring finished work back with a merge or PR into `main`.
- After `main` moves, update an agent with `git merge main` inside that worktree.
- This repo's local `main` tracks `origin/master`. Push `main` to `origin/master` only when the user asks.

## Add, remove, sync

```powershell
$parent = (Resolve-Path ..).Path
$n = 6
git worktree add "$parent\Agents\Agent$n" -b "agent/agent$n"

git worktree remove "$parent\Agents\Agent3"
git branch -d agent/agent3   # only after it is merged, and only if the user agrees

Set-Location "$parent\Agents\Agent1"
git merge main
```

## Checklist

```text
Parallel orchestration:
- [ ] HEAD exists (or a first commit was created)
- [ ] Worktrees are under <PARENT>/Agents, not inside kill-build
- [ ] AgentN is on branch agent/agentN
- [ ] git worktree list matches the folders
- [ ] Each agent has its own window, task, and file set
- [ ] Absolute paths were reported
- [ ] .cursor/ was not gitignored
- [ ] Finished agents followed update-knowledge on their own branch
```

## Hard rules

- Never create `kill-build/Agents/`.
- Branch name is always `agent/agentN` for folder `AgentN`.
- Confirm toplevel and branch before editing.
- No force-push. Do not delete another agent's branch unless the user asks.
- Do not treat Cursor's temporary worktrees as the team fleet.
- After create, move, or remove, run `git worktree list` and report paths.

## More detail

- Commands for bash and the full fleet: [reference.md](reference.md)
- Long-form layout: `AGENTS_WORKTREES.md` at the `kill-build` root

## After each agent finishes

When that agent's task is completed or deployed, read and follow `.cursor/skills/update-knowledge/SKILL.md` before the final reply.

Do this on the agent's own branch. Do not edit `main` or another Agent folder to write the update.

Knowledge notes are shared. Update only the notes that task changed, plus one new entry at the top of `.cursor/knowledge/05-Development/Session-Log.md`. `Task-Board.md`, `Roadmap.md`, and `Session-Log.md` are shared — if several agents finish together, those three files will need a merge. Do not give the same knowledge file to two agents in one wave.
