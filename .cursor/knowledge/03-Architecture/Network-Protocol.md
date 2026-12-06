---
tags: [architecture, multiplayer, network]
---

# Network Protocol

`PROTOCOL_VERSION = 1` in `shared/src/protocol/types.ts`.

## Client → server

`JOIN_ROOM`, `PLAYER_INPUT` (seq + unit move/aim, **no position**), `SELECT_UPGRADE`, `RESPAWN_REQUEST`, `PING`, `LEAVE_ROOM`, `SANDBOX_CONFIG`

## Server → client

`ROOM_JOINED`, `ROOM_STATE`, `INITIAL_WORLD_STATE`, `WORLD_SNAPSHOT`, `PLAYER_JOINED/LEFT`, `PLAYER_DIED`, `PLAYER_RESPAWNED`, `UPGRADE_AVAILABLE`, `UPGRADE_ACQUIRED`, `PONG`, `MATCH_ENDED`, `ERROR`, `METRICS`

`SnapshotPlayer.respawnInMs` — countdown while dead. `moveSpeed` / optional `junieX`/`junieY` for prediction + companion.

`UPGRADE_AVAILABLE` is sent only to the leveling player (non-pause UI). `UPGRADE_ACQUIRED` is broadcast.

`MATCH_ENDED.players` — final roster for overlay + SQLite persist.

## Encoding (current)

- **Control messages:** JSON (`ROOM_JOINED`, upgrades, `METRICS`, …)
- **Snapshots:** binary (`shared` `encodeSnapshotMessage` / `decodeSnapshotMessage`) for `WORLD_SNAPSHOT` + `INITIAL_WORLD_STATE` — lower bandwidth + cheaper parse than JSON
- Snapshot backpressure: skip enqueue when `bufferedAmount > 256KB`
- Gameplay projectiles: **spawn/despawn deltas**; client integrates ballistics
- Gameplay enemies: **spawns + despawns + compact `enemyUpdates`** at snapshot Hz; INITIAL keyframe; recovery keyframe only after a backpressure skip (not on a timer — timed full replaces caused mass snap-back)
- Soft projectile cap 220; over-cap drops farthest-from-players (not FIFO) so late multidir fire does not cull near shots
- Client: input send throttled to sim Hz; render dt clamped; snapshot ring kept short (~20) to limit GC
- Snapshot deltas are committed only after a successful WS send (skipped backpressure frames no longer drop spawns)
- Optional sections: `combatFx` (pulse/fuse rings), `markedEnemyIds` (YouTrack marks), `poisonedEnemyIds` (PyCharm DoT)
- Player flags: Bit3 overdrive active, Bit4 shield; optional `qodanaRadius` / `shield` extras
- Sandbox still full-streams enemies/projectiles (now also binary-encoded)
- Positions quantized to 0.1 (binary int16×10)
- Binary codec **v4**: enemy pose `vx/vy` for client integration
- Client enemy/remote visuals: **pin to latest auth each snapshot**, extrapolate at most ~1 snapshot (`auth + vel*age`). Long ballistic overshoot + re-pin was the mid-move “rewind” and bullet miss look. Tick monotonic (`tick <= last` ignored).
- Local player: prediction owns pose while moving; soft auth blend removed.
- Projectiles: still ballistic from spawn (hits are server-auth).
- Diags: `diagVisualRewind.ts`, `diagCatchUpRewind.ts` from `server/`

## Related

- [[Multiplayer-Architecture]]
- [[Performance-Strategy]]
