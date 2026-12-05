---
tags: [design, deadline]
---

# Deadline System

Two parallel clocks of pressure:

| System | Behavior |
|--------|----------|
| **Timer** | Counts down from 120 s. Hits 0 → lose |
| **Deadline bar** | Fills on each kill. Full before timer ends → win |

Spawn rate increases as the timer runs down (more chaos near the end).

## Outcomes

- Bar full, time remaining → `DEADLINE SAVED`
- HP 0 or time 0 → `BUILD FAILED`

## Related

- [[Game-Rules]]
- [[Scoring]]
