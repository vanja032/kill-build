---
name: update-knowledge
description: >-
  Update the Obsidian vault at .cursor/knowledge/ after a finished task,
  deploy, or shipped change so notes match what was built. Use when a task
  is completed, a feature is deployed, a bugfix lands, the user says done
  or shipped, or before the final reply of an implementation task.
---

# Update knowledge

Run this before the final reply when a task or deploy is finished. Skip it only when the turn changed nothing (a pure question, or a review with no edits).

Vault root: `.cursor/knowledge/`. Layout rule: `.cursor/rules/obsidian-knowledge.mdc`.

## Steps

1. List what actually changed: behavior, files, and decisions. Ignore plans that were not built.
2. Edit the matching notes in the table below. Update a note that already exists. Do not add a second copy of the same fact.
3. If a tracked task moved, set its status on `05-Development/Task-Board.md` and the matching phase on `01-Project/Roadmap.md`. Status words: `todo`, `doing`, `done`, `backlog`.
4. Settled choice: append `06-Decisions/Decision-Log.md` using `07-Templates/Decision-Template.md`, newest first. Remove or close the row in `06-Decisions/Open-Questions.md`.
5. Still unresolved: add a row to `Open-Questions.md`. Do not invent HP, spawn rates, or a score formula.
6. New enemy, upgrade, task spec, or decision starts from `07-Templates/`. Link it from the parent note. Link it from `00-Home.md` only when it is a new top-level page.
7. Add one entry at the top of `05-Development/Session-Log.md` (newest first).
8. Wiki links are `[[File-Name|Label]]`. Do not use `../`.

## Where facts go

| Change | Note |
|--------|------|
| Rules, timer, win/lose | `02-Game-Design/Game-Rules.md`, `Deadline-System.md` |
| Player, controls, combat | `Player.md`, `Controls.md`, `Combat.md` |
| Enemy | `02-Game-Design/Enemies/<Name>.md` |
| Upgrade | `02-Game-Design/Upgrades/<Name>.md` and `Upgrade-System.md` |
| Score | `02-Game-Design/Scoring.md` |
| Client structure | `03-Architecture/Game-Architecture.md` |
| API, database, hosting | `API.md`, `Database.md`, `Backend-Architecture.md`, `Local-Deployment.md` |
| Art, UI, audio | `04-Visuals/` |
| Tests | `05-Development/Testing.md` |

## Session log entry

```markdown
## YYYY-MM-DD — <short title>

- What shipped:
- Notes touched:
- Still open:
```

## Do not

- Put durable notes outside `.cursor/knowledge/`.
- Mark a task `done` when the work is partial. Use `doing`.
- Commit or push unless the user asked.
- Edit `main` or another Agent folder from an agent worktree. Write the update on the current branch.
