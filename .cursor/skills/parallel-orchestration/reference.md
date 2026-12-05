# Parallel orchestration — reference

Run these from the main repo (`kill-build`) unless a step says otherwise.

## Skills on the parent workspace

If Cursor is opened on `<PARENT>` (not on `kill-build`), sync with `<PARENT>/link-cursor.ps1` or `link-cursor.sh` (outside the git repo). Use a real copy. Do not symlink `<PARENT>/.cursor`. Details: `.cursor/knowledge/05-Development/Team-Setup.md`.

## Resolve the parent folder

PowerShell:

```powershell
$parent = (Resolve-Path ..).Path
```

bash:

```bash
parent="$(cd .. && pwd)"
```

Do not paste the literal text `<PARENT>` into a command.

## Empty repository

`git worktree add` fails until the repo has one commit.

```powershell
# from kill-build, only when git rev-parse HEAD fails
git add README.md
git commit -m "Initialize repository so agent worktrees can be created."
```

## PowerShell fleet (Agent1–Agent5)

```powershell
$parent = (Resolve-Path ..).Path
New-Item -ItemType Directory -Path "$parent\Agents" -Force | Out-Null

1..5 | ForEach-Object {
  $path = Join-Path $parent "Agents\Agent$_"
  $branch = "agent/agent$_"
  if (Test-Path $path) {
    Write-Output "exists $path"
  } elseif (git show-ref --verify --quiet "refs/heads/$branch") {
    git worktree add $path $branch
  } else {
    git worktree add $path -b $branch
  }
}

git worktree list
```

## bash fleet (Agent1–Agent5)

```bash
parent="$(cd .. && pwd)"
mkdir -p "$parent/Agents"

for n in 1 2 3 4 5; do
  path="$parent/Agents/Agent$n"
  branch="agent/agent$n"
  if [ -d "$path" ]; then
    echo "exists $path"
  elif git show-ref --verify --quiet "refs/heads/$branch"; then
    git worktree add "$path" "$branch"
  else
    git worktree add "$path" -b "$branch"
  fi
done

git worktree list
```

## Identity check

```powershell
git rev-parse --show-toplevel
git branch --show-current
git status -sb
```

## Cursor session worktrees

These are optional and temporary. They do not replace `Agents/AgentN`.

- Agents Window: start or move an agent with the worktree option.
- IDE: `/worktree <task>` for one isolated run.
- IDE: `/best-of-n` to compare models on the same prompt.
- Setup hooks: `.cursor/worktrees.json` (`setup-worktree-windows`, `setup-worktree-unix`).

Cursor may delete old session worktrees, including ones with uncommitted work, once they fall outside its machine cap. Keep the team fleet under `<PARENT>/Agents`.

## After a task is finished

Follow `.cursor/skills/update-knowledge/SKILL.md` on the agent's own branch before the final reply. That step is also the last section of `SKILL.md`.

## This machine

| Path | Branch |
|------|--------|
| `D:/Projects/JetBrains/kill-build` | `main` (tracks `origin/master`) |
| `D:/Projects/JetBrains/Agents/Agent1` | `agent/agent1` |
| `D:/Projects/JetBrains/Agents/Agent2` | `agent/agent2` |
| `D:/Projects/JetBrains/Agents/Agent3` | `agent/agent3` |
| `D:/Projects/JetBrains/Agents/Agent4` | `agent/agent4` |
| `D:/Projects/JetBrains/Agents/Agent5` | `agent/agent5` |
