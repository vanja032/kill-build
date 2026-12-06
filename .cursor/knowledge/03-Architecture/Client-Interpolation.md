---
tags: [architecture, multiplayer, client]
---

# Client Interpolation

1. WS messages → `SnapshotBuffer` only
2. Render loop applies **every** `snapshotsAfter(lastAuthTick)` in order (not only newest) so one-shot `enemySpawns` / join keyframes are not skipped
3. **`WorldVisualSim`**: enemies/remotes **lerp auth→auth** between consecutive snapshot poses (never extrapolate past latest auth, never pin display from an overshot pose). Unknown `enemyUpdates` upsert a sprite (missed spawn safety)
4. **Projectiles**: ballistic after first spawn sample — **no** per-snapshot position snaps (fixes bullet stutter)
5. **Local player** predicts motion every frame; while moving trust local integrate; hard snap only on large error / respawn; no soft auth blend while moving
6. Camera follow lerp (~0.22); `roundPixels` off; arena grid drift off in CO-OP
7. Snapshots remain authoritative for spawn/despawn/HP/combat — visuals run at render rate
8. `EntityRenderer` reuses sprites by stable entity id
9. Crowded fights: fill-only enemy cubes; at most **10** nearest damaged HP bars (pooled); projectiles batched into one Graphics; CO-OP arena uses `ArenaBackdrop` **lite**
10. **Root cause of mid-move rewind:** extrapolate `auth+vel*dt` then re-pin `xy=auth` on the next sample → display was ahead of lagged/mismatched auth → visible yank back + bullets (server-auth) looked like misses. Fix: segment `from=prevAuth → to=newAuth`, `t=since/span`, hold at `to` until next sample. Seam is continuous even when server reverses. Diag: `server/src/multiplayer/diagAuthLerp.ts`
11. Respawn: `hardResync(x,y)` from `PLAYER_RESPAWNED` — never `reset()` to origin. Local muzzle nudge origin only (server `PLAYER_RADIUS*2` = 36).
12. Hits: server uses **swept** bullet segments. Client hurt flash on HP drop; hurt foes keep HP-bar priority.
13. Feel: pooled Solo **bullet sprites** (cap 96); snapshot `combatFx` pulse/fuse rings + `markedEnemyIds` magenta strokes.

## Related

- [[Multiplayer-Architecture]]
- [[Network-Protocol]]
