---
tags: [design, combat]
---

# Combat

## Player offense

- Auto-fire along the character’s **facing** only ([[Decision-Log|D-017]]). Facing comes from the left stick (mobile) or arrow keys (desktop).
- Does **not** auto-aim the nearest enemy.
- Fire rate + damage from [[Player]] stats (buffed by upgrades)
- Upgrade modifiers:
  - [[IntelliJ-IDEA|IntelliJ IDEA]] — pierce / chain
  - [[CLion]] — fire rate & move speed
  - [[Junie]] — orbiting drone DPS

## Enemy offense

Contact (or proximity) damage against player HP. Tech Debt hits harder than Bug.

## Collisions

- Bullets ↔ enemies → damage / kill
- Enemies ↔ player → HP loss
- Exact hitboxes TBD; MVP uses rectangle bodies

## Related

- [[Controls]]
- [[Bug]]
- [[Tech-Debt]]
- [[Deadline-System]] (kills feed the bar)
