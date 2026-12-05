---
tags: [design, scoring]
---

# Scoring

## Current formula (proposed)

```text
score = kills × 10 + seconds_left × 50
```

Time bonus applies **only if** the deadline is saved.

- Faster save → higher score
- After a run: enter nickname → score saved via API

## Open decision

Should score be **kills only**, **time-to-fill only**, or the **combined** formula above?

Tracked in [[Open-Questions|Open Questions]]. Change this note when decided.

## Related

- [[Database]] (`runs` table)
- [[API]]
