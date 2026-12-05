---
tags: [dev, testing]
---

# Testing

## How to verify

Player-visible work uses the Playwright MCP (`npx @playwright/mcp@latest`) against the local origin. Rule: `mcp-and-docs.mdc`. If that namespace is not loaded, say so. Do not claim the screen was checked.

When a completed task adds a player-visible path, add a checklist row in the same turn as the knowledge update.

## MVP bar

- Desk: menu loads ✓; landscape ✓; WASD + arrow aim ✓; facing-only fire ✓; enemies/kills ✓; win/lose ✓; upgrade cards fit 844×390 / 667×375 / portrait-forced (no overflow) ✓; Junie Armed pick after Lv1 ✓; Menu↔Game↔GameOver navigation ✓; `/api/runs` + Menu stats ✓; `GET /api/booth` ✓; `/booth` host page shows QR (player Menu does not)
- Phone on booth Wi-Fi: scan QR from **`/booth`** after `npm run booth`; dual sticks ([[Local-Deployment]]) — confirm on a real device before the event

## With the skeleton

- Unit tests for the score formula and for run validation (`400` on a bad body)
- Spawn curve test once the numbers live in the constants module

## Related

- [[Scoring]]
- [[API]]
- [[Before-Development]]
- [[Local-Deployment|Local Deployment]]
