---
tags: [dev, onboarding, team]
---

# Team Setup

How every developer gets the same layout, skills, rules, and knowledge. Source of truth for product code and `.cursor/` is the `kill-build` git repo. **External helper scripts stay outside that repo**, next to the clone.

## Target disk layout (recreate on every machine)

```text
<PARENT>/
  kill-build/                 # git clone (branch main) — tracked project
    .cursor/                  # skills, rules, knowledge (committed in git)
  Agents/                     # optional parallel fleet — sibling, NOT inside kill-build
    Agent1/ … Agent5/
  .cursor/                    # ONLY if Cursor opens <PARENT> — real copy of kill-build/.cursor
  link-cursor.ps1             # OUTSIDE the repo — Windows sync helper
  link-cursor.sh              # OUTSIDE the repo — macOS/Linux sync helper
```

On this machine `<PARENT>` is `D:\Projects\JetBrains`. Other environments must create the same **sibling** structure: clone `kill-build`, keep `Agents/` and `link-cursor.*` next to it, never inside the git tree.

Do **not** commit `link-cursor.ps1` / `link-cursor.sh` into `kill-build`. Copy or recreate those helpers on each machine from this guide / the lead machine’s parent folder.

## Root keep / drop (this machine)

| Path | Keep? | Why |
|------|-------|-----|
| `kill-build/` | yes | Git project (code + `.cursor/`) |
| `Agents/Agent1…5` | yes | Parallel worktree fleet |
| `link-cursor.ps1` / `.sh` | yes | Outside-repo sync helpers |
| `<PARENT>/.cursor/` | yes if Cursor opens `<PARENT>` | Real copy of `kill-build/.cursor`; delete only if you never open the parent workspace |
| `<PARENT>/.idea/` | local only | JetBrains IDE metadata for the parent folder — not part of the game repo; do not commit into `kill-build` |

Do **not** add `scripts/` inside `kill-build` for link-cursor. Do **not** put `Agents/` inside `kill-build`. No second knowledge tree outside `.cursor/knowledge/`.

## Clone and open (minimum)

1. Create `<PARENT>` and clone `kill-build` into it.
2. Open **`kill-build`** as the Cursor workspace. Skills and rules load from `kill-build/.cursor/`.
3. Read [[00-Home|Home]], [[Before-Development]], and [[Coding-Standards]].
4. Do **not** invent a second `AI/` or `docs/` tree.

No `link-cursor` step is required when Cursor is opened directly on `kill-build`.

## When Cursor opens the parent folder

If the workspace root is `<PARENT>` (so both `kill-build/` and `Agents/` are visible):

1. Place `link-cursor.ps1` (and/or `link-cursor.sh`) in `<PARENT>` — outside the repo.
2. **Do not** create a junction or symlink from `<PARENT>/.cursor` → `kill-build/.cursor`. Cursor `realpath()` scopes those skills back into `kill-build` and they disappear from the parent workspace.
3. Run a **real file copy** from `<PARENT>`:

```powershell
.\link-cursor.ps1
# optional user-wide skill copies:
.\link-cursor.ps1 -InstallUserSkills
```

```bash
chmod +x ./link-cursor.sh
./link-cursor.sh
./link-cursor.sh --install-user-skills
```

4. Reload the Cursor window or start a **new chat**.
5. Re-run after every `git pull` that changes `kill-build/.cursor/`, while using the parent workspace.

## Optional: user-wide skills

Still a **copy**, not a symlink: `-InstallUserSkills` / `--install-user-skills` writes `%USERPROFILE%\.cursor\skills\` or `~/.cursor/skills/`. Project `.cursor/` in git remains the team source of truth.

## Parallel agents

Follow `.cursor/skills/parallel-orchestration/SKILL.md` and `AGENTS_WORKTREES.md`.

- Worktrees live under `<PARENT>/Agents/AgentN`, branch `agent/agentN`.
- Never create `kill-build/Agents/`.
- Open each Agent folder as its **own** Cursor window. That checkout already contains `.cursor/` from git — no extra symlink.
- After a task finishes: `.cursor/skills/update-knowledge/SKILL.md` on that agent’s branch.

## MCP (local, per machine)

| MCP | Role | Commit? |
|-----|------|---------|
| Context7 | Current library docs before coding | Config/tokens stay **local** — never commit API keys |
| Playwright | Player-visible browser checks | `npx @playwright/mcp@latest` in local MCP config |
| jetbrains_air_ide | JetBrains IDE actions when needed | Local |
| Postgres | **Not** used for this game | Do not point game data here |

Rule: `mcp-and-docs.mdc`. Game DB is SQLite on the booth laptop ([[Database]]).

## Obsidian knowledge

Open `<clone>/.cursor/knowledge/` as an Obsidian vault. Start at [[00-Home]]. Layout rule: `obsidian-knowledge.mdc`.

## Checklist for a new teammate / new environment

```text
Team setup:
- [ ] Created <PARENT>/ with kill-build clone as a sibling folder
- [ ] .cursor/ inside kill-build is present and not gitignored
- [ ] link-cursor.ps1 / link-cursor.sh placed NEXT TO kill-build (not inside the repo)
- [ ] Opened kill-build in Cursor OR ran parent link-cursor for parent workspace
- [ ] Did NOT symlink parent .cursor
- [ ] New chat / reload after sync
- [ ] Optional: -InstallUserSkills for user-wide skill names
- [ ] Context7 + Playwright MCP configured locally (no secrets in git)
- [ ] Agents/ only as sibling of kill-build when using parallel agents
- [ ] Read Before-Development + Coding-Standards + Controls (D-011 touch move)
```

## Related

- [[Before-Development]]
- [[AI-Agent-Guidelines]]
- [[Local-Deployment]]
