---
tags: [design, combat]
---

# Combat

## Player offense

- Auto-fire along the character’s **facing** only ([[Decision-Log|D-017]]). Facing from **right** half-pad (mobile) or arrow keys (desktop) ([[Decision-Log|D-020]]).
- Does **not** auto-aim the nearest enemy.
- Player shots inherit ship velocity and spawn at muzzle offset (no stuck/vibrating bullets).
- Enemy edge spawns pick among candidates to stay ~110px apart (opening wave spreads around the perimeter) so HP bars do not stack on the same spot.
- Opening wave seeds after the controls hint; enemy HP bars sync on `POST_UPDATE` (after physics) to avoid jitter when they first enter view.
- Enemies use arcade `collider` against an immovable player (tighter hitboxes, bounce 0). Contact + ice shove on every collide callback (no post-separate overlap gate — that skipped rebounds). Shove axis from dominant offset; short ice coast then re-approach. Enemy sprites draw above the player (`depth` 5).
- **CO-OP shove:** same ice rebound on the server (auth) plus an immediate local visual shove so contact does not wait one snapshot.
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
- Solo: Arcade rectangle bodies. **CO-OP:** server swept segment→circle at 30 Hz (end-point tests were tunneling through small bugs).
- **CO-OP VFX:** snapshot `combatFx` (TeamCity/explode pulse, ProductionError fuse) + `markedEnemyIds` (YouTrack) + `poisonedEnemyIds` (PyCharm); client `KillFx.pulse` + mark/poison stroke. Player flags carry overdrive/shield; optional `qodanaRadius` + shield ring. Bullets use Solo sprite frames (pooled).

## Related

- [[Controls]]
- [[Bug]]
- [[Tech-Debt]]
- [[Deadline-System]] (kills feed the bar)
