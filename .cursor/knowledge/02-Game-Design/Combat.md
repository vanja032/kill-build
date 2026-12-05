---
tags: [design, combat]
---

# Combat

## Player offense

- Auto-fire along the character’s **facing** only ([[Decision-Log|D-017]]). Facing from **right** half-pad (mobile) or arrow keys (desktop) ([[Decision-Log|D-020]]).
- Does **not** auto-aim the nearest enemy.
- Player shots inherit ship velocity and spawn at muzzle offset (no stuck/vibrating bullets).
- Fire rate + damage from [[Player]] stats (buffed by upgrades)
- Upgrade modifiers (live MVP-5):
  - [[IntelliJ-IDEA|IntelliJ IDEA]] — `pierceLeft` on player bullets (= stack); bullet skips already-hit targets
  - [[CLion]] — fire rate & move speed from stack vs base `PLAYER`
  - [[Junie]] — orbit companion from Lv1 and damages enemies it touches; **shoots** nearest enemy from Lv2+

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
