---
tags: [design, progression]
---

# Progression

Kills fill XP toward the next level. Game **pauses**; player picks **1 unique power** card (see [[Upgrade-System]]).

- Draft: ~**7 kills** for early levels (`PROGRESSION.killsPerLevel`), stronger scale afterward
- Spawn interval and enemy mix scale with **player level + elapsed time** ([[Decision-Log|D-022]]); harder variants unlock earlier and hit harder
- Booth pacing draft: mid between fast/slow — player move/fire, enemy chase, and spawn intervals (`PLAYER` / entity speeds / `SPAWN`)
- Run length remains **120s** max

Exact numbers stay draft until playtest lock (Q-002).

## Related

- [[Upgrade-System]]
- [[Gameplay-Loop]]
