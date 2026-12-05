# Cursor AI workspace

Single shared folder for this project's agent assets. **Do not gitignore `.cursor/`** — every teammate needs these files after every clone.

```text
.cursor/
  skills/           # Agent Skills (SKILL.md per skill)
  rules/            # Cursor rules (.mdc) + rule docs
  knowledge/        # Obsidian vault: design, architecture, decisions
```

Team onboarding: [knowledge/05-Development/Team-Setup.md](knowledge/05-Development/Team-Setup.md).

## Skills

| Skill | Purpose |
|-------|---------|
| [parallel-orchestration](skills/parallel-orchestration/SKILL.md) | Parallel agents via sibling git worktrees. Ends with update-knowledge. |
| [update-knowledge](skills/update-knowledge/SKILL.md) | After a finished task or deploy, update the Obsidian vault |

Library docs and browser checks: rule `rules/mcp-and-docs.mdc` (Context7, Playwright, other MCPs only when needed).

## Making skills visible

### A) Workspace = `kill-build` (recommended)

No extra step. Cursor loads `.cursor/` from this repo.

### B) Workspace = parent of `kill-build`

**Do not use a junction or symlink.** Cursor `realpath()` scopes linked skills back into `kill-build` and they vanish from the parent workspace.

External helpers live **next to** the clone (not inside this repo). Recreate them on every machine:

```powershell
# from <PARENT>
.\link-cursor.ps1
```

```bash
./link-cursor.sh
```

Re-run after pulls that change `.cursor/`. Then start a **new chat** or reload the window.

### C) Optional user-wide skills

Real copy into the user skills folder (still not a symlink):

```powershell
.\link-cursor.ps1 -InstallUserSkills
```

```bash
./link-cursor.sh --install-user-skills
```

Writes `%USERPROFILE%\.cursor\skills\` or `~/.cursor/skills/`. The git-tracked project `.cursor/` stays the team source of truth.

## For agents

1. Parallel agents / worktrees → `skills/parallel-orchestration/SKILL.md`. When done → `skills/update-knowledge/SKILL.md`.
2. Prefer conventions under `.cursor/` over inventing a new layout.
3. Keep this folder committed and pushed with the rest of the project.
