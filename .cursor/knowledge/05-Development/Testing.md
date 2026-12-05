---
tags: [dev, testing]
---

# Testing

## How to verify

Player-visible work uses the Playwright MCP (`npx @playwright/mcp@latest`) against the local origin. Rule: `mcp-and-docs.mdc`. If that namespace is not loaded, say so. Do not claim the screen was checked.

When a completed task adds a player-visible path, add a checklist row in the same turn as the knowledge update.

## MVP bar

- Playwright: menu loads ✓; landscape canvas ✓; WASD move + arrow aim ✓; facing-only auto-shoot ✓; Bug/TechDebt spawn + kills ✓; win/lose ✓; upgrade pause offers 3 cards; submit/stats still MVP-6
- Playwright or API client: `POST /api/runs` then `GET /api/stats` shows the run
- Phone on booth Wi-Fi (landscape): left/right sticks + QR URL ([[Local-Deployment]])

## With the skeleton

- Unit tests for the score formula and for run validation (`400` on a bad body)
- Spawn curve test once the numbers live in the constants module

## Related

- [[Scoring]]
- [[API]]
- [[Before-Development]]
- [[Local-Deployment|Local Deployment]]
