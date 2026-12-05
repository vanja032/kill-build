---
tags: [architecture, data, gameplay]
---

# Gameplay Data

Basic structures for tracking one booth run. Client holds live state. Server stores only the finished [[API|run]] ([[Database]]).

Accepted in [[Decision-Log|D-013]]. Tunable numbers stay in the constants module ([[Decision-Log|D-008]]), not copied into these objects.

## Live run (`RunState`)

One object for the active session. Scenes and systems read/write this; do not scatter the same counters across unrelated modules.

```ts
type RunPhase = 'menu' | 'playing' | 'upgrade' | 'gameover'
type UpgradeId = string // unique power ids, e.g. 'idea-pierce' | 'junie-orbit'
type EnemyType = 'bug' | 'techDebt' | 'criticalBug' | 'memoryLeak' | 'productionError' | 'clientRequest' | 'scopeCreep'
type RunOutcome = 'saved' | 'failed_hp' | 'failed_time'

interface Vec2 {
  x: number
  y: number
}

interface PlayerState {
  hp: number
  maxHp: number
  position: Vec2
  moveSpeed: number
  damage: number
  fireRate: number
}

/** Acquired unique powers this run (order = unlock history). */
type AcquiredPowers = UpgradeId[]

interface EnemyState {
  id: string
  type: EnemyType
  hp: number
  position: Vec2
}

interface BulletState {
  id: string
  position: Vec2
  velocity: Vec2
  damage: number
  /** Pierce / chain remaining (IntelliJ stacks). */
  pierceLeft: number
}

interface RunState {
  phase: RunPhase
  /** Seconds left on the 120s clock. */
  timeLeft: number
  /** Deadline bar fill, 0..1. */
  deadlineFill: number
  player: PlayerState
  kills: number
  /** Progress toward next level-up (resets when a card is picked). */
  killsTowardLevel: number
  level: number
  acquired: AcquiredPowers
  enemies: EnemyState[]
  bullets: BulletState[]
  /** Optional orbiting drone when Junie orbit power owned. */
  junieDrone: null | { position: Vec2; fireCooldown: number }
  outcome: null | RunOutcome
}
```

## End-of-run payload (`RunSubmit`)

Built from `RunState` at game over. Matches [[API]] / [[Decision-Log|D-009]].

```ts
interface RunSubmit {
  nickname: string
  score: number
  kills: number
  timeLeft: number
  saved: boolean
}
```

`saved === (outcome === 'saved')`. Score from [[Scoring]] (Q-001 still open — one formula module).

## Optional event log (debug / booth analytics)

Not required for MVP persistence. Keep an in-memory list if systems need a short history; do not write these to SQLite unless a later task asks.

```ts
type GameplayEvent =
  | { t: number; type: 'kill'; enemyType: EnemyType }
  | { t: number; type: 'level_up'; level: number; pick: UpgradeId }
  | { t: number; type: 'player_hit'; amount: number }
  | { t: number; type: 'deadline_tick'; fill: number }
  | { t: number; type: 'outcome'; outcome: RunOutcome }
```

`t` = milliseconds since run start.

## Ownership

| Data | Owner |
|------|--------|
| `RunState` | one client store/module (e.g. `systems/run-state` or equivalent) |
| `enemies` / `bullets` | combat + spawn systems mutate; store is the list |
| `RunSubmit` | GameOver → `POST /api/runs` |
| `runs` row | server [[Database]] |

## Related

- [[Gameplay-Loop]]
- [[Game-Architecture]]
- [[API]]
- [[Database]]
- [[Player]]
- [[Deadline-System]]
