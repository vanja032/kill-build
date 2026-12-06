---
tags: [dev, log]
---

# Session Log

Newest first. One entry per completed task or deploy. The `update-knowledge` skill appends it.

## 2026-12-06 — Invisible enemy contact kills

- What shipped: Client only applied `buffer.newest` each frame, skipping intermediate delta ticks — one-shot `enemySpawns` / join keyframe never applied, then `enemyUpdates` ignored unknown ids → server contact damage with no sprites. Fix: apply all `snapshotsAfter(lastAuthTick)` in order; upsert enemies from updates if spawn was missed; clear buffer on ROOM_JOINED.
- Notes touched: [[Client-Interpolation]], this log.
- Still open: hard-refresh retest.

## 2026-12-06 — Auth→auth lerp (true rewind root cause)

- What shipped: Detailed analysis — extrapolate-then-re-pin was still wrong (display ahead of auth → every snap yanked back). `WorldVisualSim` now lerps only between consecutive auth poses; no vel extrapolation past latest auth. Diag `diagAuthLerp.ts` proves pin-after-extrap rewinds (−1px steady / −8px on reverse) and auth→auth seams stay continuous. Clean rebuild `client/dist` (`main-C3_XzqPh.js`) after wiping stale shared `tsbuildinfo`.
- Notes touched: [[Client-Interpolation]], this log.
- Still open: user device retest after hard refresh on :3000.

## 2026-12-06 — Auth-pin + short extrapolate (hit align)

- What shipped: Enemies/remotes reset xy to auth every snapshot; extrapolate ≤~36ms. Fixes mid-move “return to old pose” (overshoot then re-pin) and bullets looking like misses.
- Notes touched: [[Network-Protocol]], this log.
- Still open: booth device checklist ticks. (Superseded by auth→auth lerp — pin+extrap still rewound.)

## 2026-12-06 — Remove catch-up rewind mid-move

- What shipped: Proved catch-up-toward-auth rewinds when vel reverses (`diagCatchUpRewind.ts`, −9px toward old auth). Removed all positional catch-up; ballistic vel only + hard snap. Local predictor: no soft auth blend while moving.
- Notes touched: [[Network-Protocol]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Live diag + no-rewind catch-up

- What shipped: WS diag (`diagVisualRewind.ts`) reproduced stop-phase backward-pull signals; fixed client with velocity integrate + catch-up that strips backward component (avoids both stop rewind and hard-snap skips). Hard snap threshold 220.
- Notes touched: [[Network-Protocol]], this log.
- Still open: booth device checklist ticks; Playwright UI pass blocked (browser lock).

## 2026-12-06 — Forward-only entity visuals (no auth chase)

- What shipped: Enemies/remotes integrate velocity forward only; xy updates only on hard snap; reject `tick <= last`. Answers “timestamps?” — not needed for this bug; tick + forward integrate already prevent rewind.
- Notes touched: [[Network-Protocol]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Snap-back on player stop

- What shipped: No idle park onto lagged auth (camera yank); enemy/remote “behind” test uses pre-update velocity so chase reverses on stop no longer pull to old poses.
- Notes touched: this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Stop entity snap-back to old poses

- What shipped: When visual is ahead of lagged auth, rebase chase target onto visual (enemies + remotes) instead of pulling backward; removed hurt xy-pull toward auth.
- Notes touched: this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Movement flicker root-cause fix

- What shipped: Analysis → (1) CO-OP grid drift off (scrolling grid looked like cell hops), (2) one-shot idle park instead of per-snapshot xy overwrite, (3) no soft yank while moving (predict-first; correct only large error), (4) camera follow lerp 0.22.
- Notes touched: this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Idle self-walk fix (park on auth idle)

- What shipped: Local hull freezes on stick release; parks on auth only when server vx/vy idle; move deadzone 0.2 + larger touch deadzone; server already force-zeros idle velocity.
- Notes touched: this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Fix idle jitter after hard-follow

- What shipped: Soft reconcile again (ignore ~22px, no auth-vx copy while idle); flush input immediately on stop/start so server does not keep moving the parked player.
- Notes touched: this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Drop MP ice coast / hard auth follow

- What shipped: CO-OP player motion uses snappy `MP_MOTION_TUNING`; predictor hard-follows auth (no soft rubber-band); contact shove is a positional nudge only (no enemy ice coast).
- Notes touched: [[Server-Simulation]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Late-match stutter / bullet skip

- What shipped: Reuse spatial-hash buckets; clamp render dt; throttle input to 30 Hz; projectile cap 220 + drop-farthest; shorter snapshot ring; restore 30 Hz enemy poses (cap 40).
- Notes touched: [[Network-Protocol]], [[Server-Simulation]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Hard live enemy cap 40

- What shipped: `maxLive` / `softEnemyCap` 55→40; `spawnEnemyAt` refuses over-cap so wave / scopeCreep / interval spawn share one ceiling.
- Notes touched: [[Server-Simulation]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Respawn muzzle + lower sustained kb/s

- What shipped: Local shots always spawn on predicted muzzle (no 56px reject); ~450ms post-respawn auth lock; enemy pose updates every other tick (~15 Hz) to cut sustained ~150 kb/s.
- Notes touched: [[Network-Protocol]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — MP status above DOWNED / clarify label

- What shipped: Dropped cryptic `Room live · U N` (upgrade count); status z-index above black masks so room/reconnect shows on DOWNED + controls hint; reconnect text no longer overwritten by live spam.
- Notes touched: this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Spawn grace + delayed opening wave

- What shipped: Opening enemies wait ~3.2s after match start; join/respawn invuln ~4s (blocks all damage). Fixes dying during controls hint / “no enemies” rush kills.
- Notes touched: [[Server-Simulation]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — CO-OP ping / net badge on HUD

- What shipped: Always sample RTT + snapshot Hz/kbps in CO-OP; compact `PING · Hz · kb/s` under score (color by quality). Full metrics overlay still sandbox-only.
- Notes touched: [[UI-UX]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Remove mass snap-back keyframes

- What shipped: Dropped periodic ~2s full replaces (rewound every entity); keyframe only after backpressure skip; no ballistic bullet rewind; skip auth sinceSnap reset when visual is ahead (RTT lag).
- Notes touched: [[Network-Protocol]], [[Client-Interpolation]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Fix lost snapshot deltas + keyframe resync

- What shipped: Stop clearing spawn/despawn queues before WS send (backpressure skips were deleting events); commit only after deliver; recovery keyframes after skip; softer contact shove (no hard teleport).
- Notes touched: [[Network-Protocol]], [[Client-Interpolation]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Stop entity hop/yank

- What shipped: Removed mid-error per-snapshot position yank (main teleport cause); softer vel blend; hurt pull toned down; remotes soften vx; predictor ignore/soft back to stable values. Kept enemy pose vx/vy.
- Notes touched: [[Client-Interpolation]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Smoother CO-OP sync (enemy vx/vy)

- What shipped: Snapshot bin **v4** enemy pose velocity; removed client contact shove; tighter muzzle gate; stronger hit pull + kill meet at visual sprite; predictor soft-correct a bit more.
- Notes touched: [[Client-Interpolation]], [[Network-Protocol]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Lower CO-OP enemy density

- What shipped: Soft enemy cap / maxLive 80→55; slightly slower spawn intervals; opening seed bugs 5→4.
- Notes touched: [[Server-Simulation]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Freeze death cam + restore motion sync

- What shipped: Stop camera follow + pause arena grid while dead; freeze death pose; restore local muzzle distance gate; local shove no longer overwrites enemy auth (was desyncing bullets/enemies).
- Notes touched: [[Client-Interpolation]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — Fix post-respawn far muzzle again

- What shipped: Ignore stale dead snapshots after `PLAYER_RESPAWNED`; mark predictor dead on `PLAYER_DIED`; local bullets always spawn on predicted muzzle (removed 40px gate).
- Notes touched: [[Client-Interpolation]], this log.
- Still open: booth device checklist ticks.

## 2026-12-06 — MP status VFX + ice shove + HUD status

- What shipped: CO-OP ice shove (server auth + local visual); shield/overdrive/qodana rings + poison tint; HUD `SHD`/`OD`; snapshot bin **v3** (`qodanaRadius`/`shield`, `poisonedEnemyIds`). Kept respawn, non-pause upgrades, nearest HP bars.
- Notes touched: [[Combat]], [[Network-Protocol]], [[UI-UX]], [[Task-Board]], this log.
- Still open: booth device checklist ticks; Stretch S-1 enemy sprites if desired.

## 2026-12-06 — Booth TOP 10 scores (not last 10)

- What shipped: `/booth` leaderboard uses `stats.top10` (score DESC); title **TOP 10 SCORES**; live SSE upserts by score.
- Notes touched: [[UI-UX]], [[API]], this log.
- Still open: device checklist ticks on booth phones.

## 2026-12-06 — Solo-look arena + shared menu/GameOver

- What shipped: Full Solo arena in CO-OP (throttle 20 Hz + camera cull); menu **SOLO | MULTIPLAYER** (sandbox only `?sandbox=1`); CO-OP match end uses shared `GameOverScene` + roster.
- Notes touched: [[Art-Direction]], [[UI-UX]], [[Task-Board]], this log.
- Still open: booth device checklist ticks; Stretch S-1 enemy sprites if desired.

## 2026-12-06 — Phase 10 closed (MP-10f host preflight)

- What shipped: Expanded [[Phone-LAN-Checklist]] (feel/VFX/respawn rows); host preflight logged (booth `?play=coop`, gameplay/sandbox `mp:load` 0 errors); MP-10 / Phase 10 → done.
- Notes touched: [[Phone-LAN-Checklist]], [[Task-Board]], [[Implementation-Roadmap]], [[Performance-Benchmarks]], this log.
- Still open: booth operator ticks device rows on real phones; Stretch S-1–S-4 if desired.

## 2026-12-06 — MP-11b bullet sprites + combat VFX

- What shipped: Pooled Solo bullet sprites in CO-OP; snapshot `combatFx` (pulse/fuse) + `markedEnemyIds`; KillFx.pulse rings; magenta mark stroke on YouTrack targets.
- Notes touched: [[Task-Board]], [[Client-Interpolation]], [[Combat]], [[Network-Protocol]], this log.
- Still open: phone LAN checklist (MP-10f) to close Phase 10.

## 2026-12-06 — Fix bullets tunneling through enemies

- What shipped: Swept segment→circle bullet hits (30 Hz was missing small foes); BULLET_RADIUS 6; on HP drop pull visual to auth + white flash; hurt enemies prioritize HP bars.
- Notes touched: [[Client-Interpolation]], [[Combat]], this log.
- Still open: bullet sprites in MP; combat event VFX; phone LAN checklist.

## 2026-12-06 — Fix post-respawn muzzle + player jump

- What shipped: `hardResync` on `PLAYER_RESPAWNED` (no reset to 0,0); keep local sprite/camera across death; sync player before applying projectile spawns; muzzle offset 36 matches server.
- Notes touched: [[Client-Interpolation]], this log.
- Still open: bullet sprites in MP; combat event VFX; phone LAN checklist.

## 2026-12-06 — Fix auth rewind (all objects snap back)

- What shipped: Stop mutating auth in `step` (that drifted ahead then snapped to server every tick). Chase `auth + vel*sinceSnap` instead; remotes same pattern; vel from real sinceSnap dt.
- Notes touched: [[Client-Interpolation]], this log.
- Still open: bullet sprites in MP; combat event VFX; phone LAN checklist.

## 2026-12-06 — Fix CO-OP rubber-band snap-back

- What shipped: Enemies chase extrapolated auth (no 45% per-snap yank + dual corr); soften pose-delta velocity; local predictor ignores rearward RTT lag; gentler remote soft blend.
- Notes touched: [[Client-Interpolation]], this log.
- Still open: bullet sprites in MP; combat event VFX; phone LAN checklist.

## 2026-12-06 — CO-OP crowd stutter fix

- What shipped: Cap HP bars to 10 nearest damaged enemies + bar pool; fill-only enemy cubes (no stroke); MP `ArenaBackdrop` lite mode (skip full-world Graphics redraw); dirty fillStyle on bars.
- Notes touched: [[Client-Interpolation]], [[UI-UX]], [[Art-Direction]], [[Performance-Strategy]], this log.
- Still open: bullet sprites in MP; combat event VFX; phone LAN checklist.

## 2026-12-06 — Solo→MP feel parity batch

- What shipped: CO-OP `ArenaBackdrop`, `DamageFlash` on HP drop, `ControlsHint` gate, HUD `maxHp` from snapshots (binary v2), enemy strokes + `EnemyHealthBar` + live radius, Junie/Air Solo-sized styling.
- Notes touched: [[Upgrade-System]], [[Task-Board]], [[Network-Protocol]], this log.
- Still open: bullet sprites in MP; combat event VFX (fuse/pulse/mark); phone LAN checklist.

## 2026-12-06 — Phone CO-OP hardening

- What shipped: MP resize/visibility pad reset; WS auto-reconnect + resume; metrics overlay sandbox-only; strip `?play=coop` after join; [[Phone-LAN-Checklist]].
- Notes touched: [[Implementation-Roadmap]], [[Task-Board]], this log.
- Still open: run checklist on real booth phones → then mark Phase 10 done.

## 2026-12-06 — Binary WORLD_SNAPSHOT

- What shipped: Shared `encodeSnapshotMessage` / `decodeSnapshotMessage`; server sends binary snaps; client `arraybuffer` decode; loadClients understands binary. Gameplay avg snap **~227 B** (was ~1.3 KB JSON), inbound **~221 kbps**.
- Notes touched: [[Network-Protocol]], [[Performance-Benchmarks]], [[Implementation-Roadmap]], [[Task-Board]], this log.
- Still open: phone LAN pass to close Phase 10.

## 2026-12-06 — Tighter MP hit contact feel

- What shipped: On kill, snap nearest bullet + 1-frame enemy flash to auth pose; stronger enemy snap-blend; server `BULLET_RADIUS` 7→5.
- Notes touched: this log.
- Still open: phone LAN pass; binary if needed.

## 2026-12-06 — Fix MP bullet visuals vs hits

- What shipped: Visual bullets keep server vx/vy (no live-aim rewrite — broke with 2+ players); local muzzle only nudges origin; kill FX at auth enemy pose + cull nearby bullets; tighter enemy catch-up.
- Notes touched: this log.
- Still open: phone LAN pass; binary if needed.

## 2026-12-06 — Enemy compact snapshots + CO-OP audio

- What shipped: Gameplay `enemySpawns` / `enemyDespawnIds` / `enemyUpdates` (no type/vx/vy on poses); client velocity from pose deltas; CO-OP BGM + throttled bullet SFX. Gameplay avg snap **~1.3 KB** (was ~1.7 KB after proj deltas).
- Notes touched: [[Network-Protocol]], [[Performance-Benchmarks]], [[Implementation-Roadmap]], [[Task-Board]], this log.
- Still open: binary if needed; phone LAN pass.

## 2026-12-06 — Projectile spawn/despawn snapshots

- What shipped: Gameplay `projectileSpawns` / `projectileDespawnIds` (INITIAL keyframe); sandbox keeps full stream; 0.1 quantize; client TTL + ballistics. Gameplay avg snap **~1.7 KB** (was ~8.2 KB).
- Notes touched: [[Network-Protocol]], [[Performance-Benchmarks]], [[Implementation-Roadmap]], [[Task-Board]], this log.
- Still open: enemy deltas / binary; phone LAN pass; audio parity.

## 2026-12-06 — MP client hitch pass (FX / render)

- What shipped: Lighter MP KillFx budget; batched projectile Graphics; HUD/metrics DOM dirty/throttle; reuse visual out-buffers; aura radius dirty updates. Rebuilt dist + :3000.
- Notes touched: [[Performance-Benchmarks]], this log.
- Still open: binary snapshots; phone FPS pass; audio parity.

## 2026-12-06 — Phase 10 soak + KillFx / tool-about

- What shipped: MP KillFx on enemy despawn; non-pause tool-about toast after upgrade pick; `loadClients` METRICS soak (gameplay / heavy / stress); rebuilt `client/dist` + restarted :3000.
- Notes touched: [[Performance-Benchmarks]], [[Implementation-Roadmap]], [[Task-Board]], this log.
- Still open: binary/projectile event compression; booth Wi-Fi phone pass; audio parity.

## 2026-12-06 — MP full upgrade + HUD parity

- What shipped: Entire Solo upgrade catalog in `mpUpgrades.ts` + MatchSimulation (crit, parallel/burst/multidir, explode, TeamCity pulse, YouTrack mark, Qodana weaken, regen, shield/heal, DataGrip fill, RustRover DR, etc.). Solo-style `Hud` in CO-OP. Rebuilt client dist.
- Notes touched: [[Upgrade-System]], [[Room-Lifecycle]], [[Implementation-Roadmap]], [[Task-Board]], this log.
- Still open: Phase 10 soak/optimize; audio/VFX polish; real-phone pass.

## 2026-12-06 — MP upgrades batch 2 + Phase 9 close

- What shipped: Air agents (1→2→4), PyCharm poison DoT, WebStorm aura on authoritative sim; snapshot agents/auraRadius + client render; rebuilt `client/dist` for :3000. Phase 9 marked done (QR coop + live lobby).
- Notes touched: [[Upgrade-System]], [[Room-Lifecycle]], [[Implementation-Roadmap]], [[Task-Board]], this log.
- Still open: remaining Solo upgrade products; HUD/VFX parity; Phase 10 soak.

## 2026-12-06 — MP Phase 8–9 match persist + booth coop

- What shipped: Phase 8 — `MATCH_ENDED` roster, SQLite per seat, match overlay, room dispose. Phase 9 start — QR `?play=coop` deep-link + auto CO-OP, booth live lobby (`/api/booth/live` + SSE `lobby`), host copy updated for co-op.
- Notes touched: [[Room-Lifecycle]], [[Network-Protocol]], [[Local-Deployment]], [[Implementation-Roadmap]], [[Task-Board]], this log.
- Still open: finish Phase 9 polish on real phones; Phase 10 optimize/soak.

## 2026-12-06 — MP Phase 7 non-pause upgrades

- What shipped: Shared IDEA/CLion/Junie pool (`mpUpgrades.ts`); server level-up offers + timeout auto-pick; pierce/fire/move/overdrive/chain/Junie orbit+shoot; `UPGRADE_AVAILABLE`/`ACQUIRED`; non-pause `MpUpgradeOverlay` strip; Junie orb in snapshots/renderer; prediction uses `moveSpeed`.
- Notes touched: [[Upgrade-System]], [[Room-Lifecycle]], [[Network-Protocol]], [[Implementation-Roadmap]], [[Task-Board]], [[Decision-Log]] D-024, this log.
- Still open: Phase 8 SQLite match persist; expand MP upgrade pool later.

## 2026-12-06 — MP Phase 6 death/respawn

- What shipped: 10s respawn cooldown, `PLAYER_DIED`/`PLAYER_RESPAWNED`, client DOWNED overlay + auto respawn request, booth SSE graveyard on death (no mid-run SQLite). Fail only if no living and no pending respawns. Keeps kills; full HP on revive.
- Notes touched: [[Room-Lifecycle]], [[Implementation-Roadmap]], [[Task-Board]], [[Network-Protocol]], this log.
- Still open: Phase 7 upgrades, Phase 8 SQLite match persist.

## 2026-12-06 — Local move prediction

- What shipped: `LocalPlayerPredictor` — 60 FPS ice-move on client, soft reconcile to server (ignore &lt;14px / hard snap &gt;96px). Fixes choppy 20 Hz local movement.
- Notes touched: [[Client-Interpolation]], this log.
- Still open: remote-player smoothness if peers still look jerky.

## 2026-12-06 — Fix CO-OP stutter

- What shipped: Interp relative to newest snapshot (no Date/performance clock mix); local player undelayed; soft camera follow once; no per-frame setSize; sandbox/co-op room isolation; sim monotonic snapshot time.
- Notes touched: [[Client-Interpolation]], this log.
- Still open: optional local prediction if stick still feels late on phones.

## 2026-12-06 — MP Phase 4–5 enemies + combat

- What shipped: Authoritative enemy spawn/chase (all 7 types), spatial hash, auto-fire projectiles, bullet/contact damage, kill→deadline, match COMPLETED/FAILED. Gameplay load ~2.7 Mbps @ 5p. Soft caps 80 enemies / 150 bullets.
- Notes touched: [[Implementation-Roadmap]], [[Performance-Benchmarks]], [[Task-Board]], [[Server-Simulation]], this log.
- Still open: respawn/graveyard, upgrades, SQLite match persist, binary protocol.

## 2026-12-06 — Multiplayer foundation + perf sandbox

- What shipped: Phase 0–3 start on `multiplayer` — shared protocol/sim, `/ws` RoomManager, authoritative ice-move, snapshot interpolation, MP SANDBOX presets, metrics overlay, `npm run mp:load`. Menu CO-OP / SOLO / MP SANDBOX. Decision D-023.
- Notes touched: [[Multiplayer-Overview]], [[Multiplayer-Architecture]], [[Network-Protocol]], [[Server-Simulation]], [[Client-Interpolation]], [[Performance-Strategy]], [[Implementation-Roadmap]], [[Decision-Log]], [[Task-Board]], this log.
- Still open: real enemies/combat, binary snapshots, Phase 3 acceptance numbers from device runs.

## 2026-12-05 — Backup branch + ship polish batch

- What shipped: Committed booth polish (audio, menu ambient, FS layout, GameOver grid, spawn/collision, ice bump) on `main`; tagged snapshot on `backup/booth-event` for further main development.
- Notes touched: this log.

## 2026-12-05 — Looping BGM + bullet SFX

- What shipped: `GameAudio` — loop `background_audio.mp3` after first gesture; `bullet.wav` on each Bullet spawn. Paths in `ASSETS.audio`.
- Notes touched: [[Audio]], [[Asset-Registry]], this log.

## 2026-12-05 — Fix start-of-run approach flicker

- What shipped: Opening wave seeds after controls hint; arena keeps animating under the hint; HP bars sync on POST_UPDATE; camera roundPixels; static arena floors so gfx clear does not flash.
- Notes touched: [[Combat]], [[Art-Direction]], this log.

## 2026-12-05 — Enemy spawn separation

- What shipped: Opening wave spreads around the arena perimeter; later spawns retry edge points to stay ~110px from live enemies so stacked HP bars are rarer and approaches come from different sides.
- Notes touched: [[Combat]], this log.

## 2026-12-05 — GameOver Player line + silent save

- What shipped: Replaced PILOT / SAVED AS with lime `Player {nickname}` under the outcome title; auto-save stays silent unless it errors.
- Notes touched: [[UI-UX]], this log.

## 2026-12-05 — GameOver outcome grid

- What shipped: Game Over backdrop is only a semi-transparent grid — lime on success, red on fail; DOM panel background cleared so the grid shows.
- Notes touched: [[UI-UX]], this log.

## 2026-12-05 — Menu nickname ambient fire loop

- What shipped: `MenuAmbient` behind Menu DOM — player cube drifts, sweeps aim, fires animated bullets into empty space with muzzle sparks + cyan motes.
- Notes touched: [[UI-UX]], [[Art-Direction]], this log.

## 2026-12-05 — Fullscreen right-edge gap fix

- What shipped: On fullscreen enter/exit, clear landscape size lock and remasure; landscape FS host fills `100%` inset; portrait FS still CSS-rotates. Soft-keyboard freeze unchanged. Fixes nickname/tap gap when FS is on.
- Notes touched: [[UI-UX]], [[Controls]], this log.

## 2026-12-05 — Booth UX + realtime failed pilots

- What shipped: Restructured booth (join steps, stat cards, winners); creative dead pilots; SSE `/api/booth/events` so fails fall instantly from top to bottom.
- Notes touched: [[API]], [[UI-UX]], this log.

## 2026-12-05 — Booth graveyard of failed pilots

- What shipped: `GET /api/stats.recentFailed`; booth host drops red X player cubes with nicknames from the top to the bottom near the QR.
- Notes touched: [[API]], [[UI-UX]], this log.

## 2026-12-05 — Auto-save only + slower pacing

- What shipped: Removed GameOver SAVE button (auto-save only); slowed player fire/move, enemy chase speeds, and spawn cadence.
- Notes touched: [[UI-UX]], [[Progression]], this log.

## 2026-12-05 — Post-upgrade tool about panel

- What shipped: After upgrade pick, black center panel with longer JetBrains tool description + OK before resume.
- Notes touched: [[UI-UX]], this log.

## 2026-12-05 — Tips mask over HUD + move/rotate copy

- What shipped: Controls hint z-400 solid black over HP/XP/MENU/FS; copy clarifies left = movement, right = rotation/aim; tap to continue.
- Notes touched: [[UI-UX]], this log.

## 2026-12-05 — Tool purpose + Air/ACP upgrade copy

- What shipped: Short product purpose above each upgrade box; Air chain retitled Coding Agent → ACP Connect → Parallel Agents (same `airAgents` effects).
- Notes touched: [[Upgrade-System]], [[UI-UX]], this log.

## 2026-12-05 — Backdrop FX, kill bursts, upgrade mask

- What shipped: Richer `ArenaBackdrop` (streaks, hubs, pulse rings, dual scans); `KillFx` bursts on all kill paths; upgrade overlay z-400 semi-black mask above HUD.
- Notes touched: [[Art-Direction]], [[UI-UX]], this log.

## 2026-12-05 — Animated arena backdrop

- What shipped: `ArenaBackdrop` — scrolling neon grid, drift blooms, data motes, scan line, corner ticks behind gameplay.
- Notes touched: [[Art-Direction]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Sequential upgrades + enemy diversity

- What shipped: Unique-power upgrade DAG (20 JetBrains products × 3 steps) with official product SVG icons; RunState.acquired; faster level pacing; progressive enemy types; spawn scaling by level/time.
- Notes touched: [[Upgrade-System]], [[Progression]], [[Decision-Log]], [[Asset-Registry]], this log.
- Still open: Q-001–Q-003 (draft balance).

## 2026-12-05 — Controls hint sticks centered in halves

- What shipped: LEFT MOVE / RIGHT AIM joystick graphics sit in the center of each half-screen; START stays in the middle.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Fix MENU / fullscreen + keep official icons

- What shipped: Removed pixel upgrade backups. Official IDEA/CLion/Junie SVGs stay. In-game MENU/fullscreen sit above the canvas; MENU no longer ghost-clicks START RUN (click + arm delay).
- Notes touched: [[Asset-Registry]], [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Try official JetBrains upgrade icons

- What shipped: Active cards use official IDEA / CLion / Junie SVG marks from JetBrains brand storage.
- Notes touched: [[Asset-Registry]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — CC0 upgrade icons from OpenGameArt

- What shipped: Replaced generated tiles with CC0 net icons — IDEA lightbulb (intentions), CLion RAM module (performance), Junie pixel robot (companion). Sources listed in `public/assets/upgrades/SOURCES.txt`.
- Notes touched: [[Asset-Registry]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — 8-bit JetBrains upgrade icons

- What shipped: Live `idea.png` / `clion.png` / `junie.png` under `public/assets/upgrades/`. Upgrade cards show pixel icons. Catalog exposes `icon` paths.
- Notes touched: [[Asset-Registry]], [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — UI is HTML over the canvas

- What shipped: Menu title, HUD, controls hint, upgrade cards, game-over panel, and the in-game MENU button are DOM inside `#game-container`. Arena and sprites stay on the Phaser canvas.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Neon button clicks follow the screen

- What shipped: `NeonButton` hit testing is on the scroll-fixed container. In-game START and MENU receive taps after the camera moves. Checked in the running game.
- Notes touched: this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Neon buttons and clearer labels

- What shipped: Shared `NeonButton` for in-game MENU, controls START, and game-over actions. Menu DOM button reads START RUN. HUD center bar is labeled DEADLINE. Game-over stats use PILOT / KILLS / SCORE / TIME.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Bullet flight animation

- What shipped: Player and Junie shots play an 8-frame loop from `public/assets/sprites/projectiles/bullet/`. Nearest-neighbor filter; sprite still rotates with velocity.
- Notes touched: [[Asset-Registry]], [[Art-Direction]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Junie orbit cube deals contact damage

- What shipped: The orbiting Junie cube damages enemies it overlaps (draft cooldown in `UPGRADES.junie`). Shooting still starts at stack 2.
- Notes touched: [[Junie]], [[Combat]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — QR URL follows the open booth page

- What shipped: Booth page sends `window.location.origin` to `GET /api/booth`. QR and the URL under it use that host and port. Localhost is rewritten to the LAN address on the same port.
- Notes touched: [[API]], [[Local-Deployment]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Bullet sprite

- What shipped: Copied `bullet.png` (16×16 cyan shot) into `client/public/assets/sprites/projectiles/`. `Bullet` is an image with nearest-neighbor filter; it still rotates along velocity. Player and Junie shots share it.
- Notes touched: [[Asset-Registry]], [[Art-Direction]], this log.
- Still open: Q-001–Q-003. Other sprite slots are still empty.

## 2026-12-05 — Vite watch ignore for asset placeholders

- What shipped: `client/vite.config.ts` ignores `**/.gitkeep` so the dev server does not crash with Windows `EBUSY` on empty asset slots.
- Notes touched: this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Public asset folder layout

- What shipped: `client/public/assets/` tree (sprites, arena, upgrades, backgrounds, audio, fonts, ui) plus typed paths in `client/src/config/assets.ts`. PNG slots are empty; rectangles stay the live art.
- Notes touched: [[Asset-Registry]], [[Art-Direction]], this log.
- Still open: Q-001–Q-003. Drop real files into the slots before loading them in Phaser.

## 2026-12-05 — Booth polish: Junie arming, stable visuals, upgrade fit

- What shipped: Player hull+nose in one Container; Junie drone parented to player (no orbit jitter). Junie Lv1 = orbit only; Lv2+ = shoot (`Junie Armed` card). Responsive UpgradeScene (no phone overflow). Menu/GameOver scene-reuse teardown; MENU/`ended` gate. Cyan-only light grid; bullets inherit velocity. Neon booth MVP UX otherwise complete (force landscape, half pads, camera-follow arena, `/booth` QR).
- Notes touched: [[Junie]], [[Upgrade-System]], [[Combat]], [[Player]], [[UI-UX]], [[Testing]], this log.
- Still open: Q-001–Q-003 (draft score/kills/deadline numbers).

## 2026-12-05 — No wrap + smoother move/aim + brighter grid

- What shipped: Removed edge teleport; collide world bounds. Pads use finger-down origin. No body rotation (nose only). Bullets muzzle-offset + faster/clearer. Neon checker grid more visible.
- Notes touched: [[Player]], [[Controls]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Camera-follow large arena

- What shipped: World ~3× viewport; camera `startFollow` keeps player centered; pads use screen-space coords; spawn/bullets use world bounds. Controls unchanged.
- Notes touched: [[Player]], [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Force landscape whole flow

- What shipped: `ensureLandscape` on Menu/Game/Upgrade/GameOver; host class before boot; portrait CSS media query; GameOver landscape layout + resize.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Force landscape on open

- What shipped: `forceLandscape.ts` — CSS rotate when portrait + Phaser pointer remap; `orientation.lock` on Start/FS/first tap.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — UI polish (Playwright audit)

- What shipped: Flush neon frame (no fake letterbox inset); HUD redrawn with Graphics (fixed misaligned bars); responsive menu type + compact nick form; ControlsHint scales to viewport.
- Notes touched: this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Edge-to-edge RESIZE (drop fixed 16:9)

- What shipped: Phaser Scale.RESIZE `100%` parent — arena/UI stretch to viewport edges. Spawn/HUD/pads/arena relayout on resize. `GAME.arenaInset` instead of fixed 1280×720.
- Notes touched: [[UI-UX]], [[Controls]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Player arena edge wrap

- What shipped: Player no longer collides with world bounds; crossing an edge wraps to the opposite side.
- Notes touched: [[Player]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Scale FIT (stop vertical HUD crop)

- What shipped: Switched Phaser scale ENVELOP → FIT. Wide landscape phones were cropping top/bottom so arena/UI fell off-screen.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Neon bit UI pass

- What shipped: Shared `theme.ts` (Press Start 2P / Share Tech Mono, cyan–magenta–lime). Restyled Menu, HUD, ControlsHint, Upgrade, GameOver, DOM nick/fullscreen, booth host; neon strokes on cubes/arena grid.
- Notes touched: [[Art-Direction]], [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Invisible half-screen pads + controls tip

- What shipped: Removed visible joysticks. `HalfScreenPad` steers from each half’s center toward the finger. `ControlsHint` overlay at run start. Removed `VirtualJoystick`.
- Notes touched: [[Controls]], [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — D-020 left move / right aim

- What shipped: Swapped stick roles — left = move, right = facing. Desktop WASD/arrows unchanged. [[Decision-Log|D-020]].
- Notes touched: [[Controls]], [[Decision-Log]], [[UI-UX]], [[MVP-Scope]], [[Task-Board]], [[Roadmap]], [[Before-Development]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — Mobile: dual-touch sticks, ENVELOP fill, fullscreen

- What shipped: `activePointers: 4` + per-stick pointer ids; larger sticks; scale ENVELOP + full-page CSS; FULLSCREEN toggle on Menu/Game. Menu Start already DOM.
- Notes touched: [[Controls]], [[UI-UX]], this log.
- Still open: Q-001–Q-003. Retest both thumbs + fullscreen on a real phone (iOS FS may be limited).

## 2026-12-05 — Separate /booth host UI (D-019)

- What shipped: Standalone `booth.html` + `booth.ts` at `/booth` (QR + stats). Player Menu no longer shows QR. Vite MPA + Express `/booth` route. [[Decision-Log|D-019]].
- Notes touched: [[UI-UX]], [[Local-Deployment]], [[API]], [[Game-Architecture]], [[Decision-Log]], README, this log.
- Still open: Q-001–Q-003. Confirm phone scan against `/booth` display before the event.

## 2026-12-05 — MVP complete: MVP-7 booth QR + knowledge sync

- What shipped: `GET /api/booth` (LAN URLs + QR PNG via `qrcode`), Menu `BoothQr`, `npm run booth`, README booth section. [[Decision-Log|D-018]] nickname on Menu. Knowledge vault aligned to MVP 0–7.
- Notes touched: [[Task-Board]], [[Roadmap]], [[Local-Deployment]], [[API]], [[Game-Architecture]], [[UI-UX]], [[Testing]], [[Decision-Log]], [[Gameplay-Loop]], [[Asset-Registry]], [[Before-Development]], README, this log.
- Still open: Q-001–Q-003 (balance). Stretch S-1…S-4 backlog.

## 2026-12-05 — Nickname on Menu (not GameOver)

- What shipped: DOM nickname lives on Menu; Start requires 1–16 chars; stored in registry + localStorage. GameOver shows nick and auto-saves the run (manual SAVE RUN still available).
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003. Next: MVP-7 QR → phone on local network.

## 2026-12-05 — MVP-6 save run + menu stats

- What shipped: Client `api/client` posts `RunSubmit` and loads stats. GameOver nickname DOM input + SAVE RUN. Menu shows totalSaved + highScore. Server routes already existed; verified via Vite `/api` proxy.
- Notes touched: [[Task-Board]], [[Roadmap]], [[UI-UX]], [[API]], [[Game-Architecture]], [[Testing]], this log.
- Still open: Q-001–Q-003. Next: MVP-7 QR → phone on local network.

## 2026-12-05 — MVP-5 upgrade pick (IDEA / CLion / Junie)

- What shipped: Level-up pauses Game and launches UpgradeScene with 3 product cards. `upgrades/*` apply stacks (max 3): IDEA pierce, CLion fire rate + move speed, Junie orbiting drone. Combat reads pierce/fireRate; bullets skip already-hit targets.
- Notes touched: [[Task-Board]], [[Roadmap]], [[Upgrade-System]], [[Combat]], [[Game-Architecture]], [[Testing]], [[UI-UX]], this log.
- Still open: Q-001–Q-003. Next: MVP-6 persist runs + stats.

## 2026-12-05 — Per-enemy floating HP bars

- What shipped: Shared `ui/EnemyHealthBar` on Bug and TechDebt. Bars track position each chase tick and refresh fill on bullet hit; destroy with the enemy.
- Notes touched: [[UI-UX]], [[Bug]], [[Tech-Debt]], [[Game-Architecture]], this log.
- Still open: Q-001–Q-003. Next: Wave D (MVP-5 upgrades).

## 2026-12-05 — Sync Agent1 → main; retire Wave stubs

- What shipped: Agent1 is source of truth for MVP-1…4 + D-017. `playwright-visual/` gitignored. Agent2–5 stub trees cleaned and fast-forwarded to `main` after merge.
- Notes touched: this log, `.gitignore`.
- Still open: Q-001–Q-003. Next: Wave D (MVP-5 upgrades).

## 2026-12-05 — HUD bars + GameOver/Menu overlap fix

- What shipped: Health bar left + XP bar right on Hud. Menu/GameOver use opaque full-screen backdrops and stop sibling scenes so BUILD FAILED / DEADLINE SAVED no longer overlay KILL//BUILD.
- Notes touched: [[UI-UX]], this log.
- Still open: Q-001–Q-003.

## 2026-12-05 — D-017 landscape + dual sticks + facing fire

- What shipped: Canvas `1280×720`. Left virtual stick aims/faces; right stick moves. Desktop WASD move + arrow aim. Auto-fire only along facing (`CombatSystem`). Yellow facing tip on player. [[Decision-Log|D-017]] supersedes D-011.
- Notes touched: [[Controls]], [[Combat]], [[Player]], [[UI-UX]], [[MVP-Scope]], [[Task-Board]], [[Roadmap]], [[Testing]], [[Game-Architecture]], [[Decision-Log]], this log.
- Still open: Q-001–Q-003. Next: Wave D upgrades; commit/merge when asked.

## 2026-12-05 — Wave C: MVP-3 + MVP-4 on Agent1

- What shipped: Live Bug/TechDebt spawn + chase, bullet/contact collisions, Hud + 120s RunTimer, win (`DEADLINE SAVED`) / lose (`BUILD FAILED`) → GameOver. Playwright: enemies spawn, kills fill bar, forced win/lose screens. Gate 0 commit/merge still deferred until asked. Agents 2–3 polishing spawn/collision on their branches in parallel.
- Notes touched: [[Task-Board]] (MVP-3/4 done), [[Roadmap]], [[Testing]], [[Game-Architecture]], this log.
- Still open: Q-001–Q-003. Next: Wave D (MVP-5 upgrades). Ask to commit/merge agent branches when ready.

## 2026-12-05 — MVP-1 + MVP-2 on Agent1; Wave B parallel

- What shipped: Playwright-verified movement (WASD/arrows) and auto-shoot (`CombatSystem` + `Bullet`) at `TargetDummy` stand-ins until real enemy spawn merges. `__killBuildGame` test hook. Wave B running on Agent2 spawn/chase, Agent3 collision helpers, Agent4 timer/Hud, Agent5 progression — disjoint files.
- Notes touched: [[Task-Board]] (MVP-1/2 done), [[Roadmap]], [[Game-Architecture]], [[Testing]], [[Combat]], this log.
- Still open: Q-001–Q-003. Merge Wave A/B agent branches into `main` when asked. MVP-3 replaces dummies with Bug/TechDebt spawn.

## 2026-12-05 — Wave A: MVP-1 movement (Agent1)

- What shipped: Player entity + InputSystem (WASD/arrows + touch swipe L/R/U/D, no stick). GameScene moves the player. Typecheck clean on agent/agent1.
- Notes touched: [[Task-Board]] (MVP-1 doing), this log. Parallel stubs on Agent2–5 (enemies, combat, Hud, scoring) are separate branches.
- Still open: Q-001–Q-003. Next: merge Agent1 → main, then Wave B wire-up.

## 2026-12-05 — MVP-0 scaffold + agent fleet sync

- What shipped: npm workspaces monorepo (`shared` / `client` / `server`). Menu loads in Playwright at :5173. Express `/api/stats` on :3000. SQLite via `node:sqlite` (D-016). Agents 1–5 merged to current `main`. Draft constants in `client/src/config/constants.ts`.
- Notes touched: [[Task-Board]], [[Roadmap]], [[Decision-Log]] (D-015, D-016), [[Database]], [[Backend-Architecture]], [[Game-Architecture]], README, this log.
- Still open: Q-001, Q-002, Q-003 (draft values in constants). Next: parallel Agent hand-off for MVP-1…3.

## 2026-12-05 — TypeScript only (D-014)

- What shipped: [[Decision-Log|D-014]] — client and server application code are TypeScript only (`strict`, ESM, `.ts`). Rule `typescript.mdc`. Updated [[Coding-Standards]], architecture notes, and agent guidelines.
- Notes touched: [[Decision-Log]], [[Coding-Standards]], [[Before-Development]], [[System-Overview]], [[Game-Architecture]], [[Backend-Architecture]], [[AI-Agent-Guidelines]], this log.
- Still open: Q-001, Q-002, Q-003.

## 2026-12-05 — Default branch is main only

- What shipped: Local `main` tracks `origin/main`. Docs no longer say `origin/master`. Remote `master` left for the user to delete by hand after setting GitHub default to `main`.
- Notes touched: parallel-orchestration skill/reference, worktree-identity, rules README, this log.
- Still open: Q-001, Q-002, Q-003.

## 2026-12-05 — Root audit + gameplay data

- What shipped: Audited `<PARENT>` — keep `kill-build`, `Agents/`, external `link-cursor.*`, parent `.cursor` only if parent workspace is used; `.idea` is local IDE only. No in-repo scripts folder. Defined [[Gameplay-Data]] (`RunState`, `RunSubmit`, optional events) as [[Decision-Log|D-013]].
- Notes touched: [[Team-Setup]], [[Gameplay-Data]], [[Decision-Log]], [[Game-Architecture]], [[System-Overview]], [[Database]], [[Gameplay-Loop]], [[00-Home]], this log.
- Still open: Q-001, Q-002, Q-003. Agent branches are behind `main` until merged — not deleted.

## 2026-12-05 — Team setup; scripts stay outside repo

- What shipped: [[Team-Setup]] and [[Decision-Log|D-012]] — every environment recreates sibling `<PARENT>` layout. `link-cursor.ps1` / `.sh` live **next to** `kill-build`, not inside git. Real copy for parent `.cursor`; no symlink. In-repo `scripts/link-cursor*` removed.
- Notes touched: [[Team-Setup]], [[Decision-Log]], [[Before-Development]], READMEs, AGENTS_WORKTREES, parallel-orchestration reference, this log.
- Still open: Q-001, Q-002, Q-003.

## 2026-12-05 — Mobile touch move, no stick

- What shipped: [[Decision-Log|D-011]] — mobile web moves by finger drag/swipe mapped to left/right/up/down. No on-screen joystick. Desktop stays WASD/arrows. Updated [[Controls]], [[UI-UX]], MVP-1, and related notes. Removed the planned joystick asset.
- Notes touched: [[Decision-Log]], [[Controls]], [[UI-UX]], [[Asset-Registry]], [[Game-Architecture]], [[MVP-Scope]], [[Project-Goals]], [[Roadmap]], [[Task-Board]], [[Gameplay-Loop]], [[Testing]], [[Coding-Standards]], this log.
- Still open: Q-001, Q-002, Q-003. Exact swipe dead-zone / release-to-stop tuning stays in the input constants module when coded.

## 2026-12-05 — Pre-development pass

- What shipped: Reviewed the repo. It still has no `client/` or `server/`. Added [[Before-Development]], MVP-0, and decisions D-007 (one origin), D-008 (one constants module), D-009 (API JSON), D-010 (Context7, Playwright, other MCPs). Closed Q-004. Added rule `mcp-and-docs.mdc` and a root `.gitignore`.
- Notes touched: [[Before-Development]], [[Decision-Log]], [[Open-Questions]], [[API]], [[Database]], [[Local-Deployment]], [[Game-Architecture]], [[Testing]], [[Task-Board]], [[Roadmap]], [[Coding-Standards]], [[AI-Agent-Guidelines]], [[00-Home]], this log.
- Still open: Q-001 score formula, Q-002 kills per level, Q-003 bar fill per kill. D-005 JSON file is still not created.

## 2026-12-05 — Code shape and content config

- What shipped: Recorded [[Decision-Log|D-006]] (clean, modular, secure, current code; header comment on every file) in [[Coding-Standards]], [[Game-Architecture]], and [[Backend-Architecture]]. Recorded [[Decision-Log|D-005]]: one JSON will later hold enemies, spawn points, and other variations. That JSON is not created. D-005 is the only note for it.
- Notes touched: [[Decision-Log]], [[Coding-Standards]], [[Game-Architecture]], [[Backend-Architecture]], [[AI-Agent-Guidelines]], [[System-Overview]], this log.
- Still open: Q-001 scoring formula, Q-002 kills per level, Q-003 bar fill per kill, Q-004 API host. D-005 schema, path, and loader are unset on purpose.

## 2026-12-05 — Knowledge vault pass

- What shipped: Wiki links now use filenames (`[[File-Name|Label]]`). Added the `update-knowledge` skill and called it from the end of `parallel-orchestration`. Added a worktree identity rule and a small Obsidian vault config.
- Notes touched: vault links, this log, [[Decision-Log]], [[Task-Board]], [[Roadmap]], [[00-Home]], [[AI-Agent-Guidelines]], [[Coding-Standards]].
- Still open: Q-001 scoring formula, Q-002 kills per level, Q-003 bar fill per kill, Q-004 API host.
