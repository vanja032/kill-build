/**
 * Multiplayer protocol contracts (versioned).
 * Control messages stay JSON; snapshots may later move to binary codecs.
 */

export const PROTOCOL_VERSION = 1;

/** Room lifecycle owned by the server. */
export type RoomLifecycle =
  | 'WAITING'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'DISPOSED';

export const MP_CONFIG = {
  maxPlayersPerRoom: 5,
  simHz: 30,
  /** Match sim rate so enemies/players have a new sample every tick. */
  snapshotHz: 30,
  /** Short LAN buffer (~2 snapshots). */
  interpDelayMs: 66,
  /** Seat hold after unexpected disconnect (ms). */
  disconnectGraceMs: 15_000,
  /** Respawn cooldown after death (ms). */
  respawnCooldownMs: 10_000,
  worldWidth: 2400,
  worldHeight: 1400,
  /** Soft gameplay caps (sandbox may go higher). */
  softEnemyCap: 40,
  /** Higher late-game fire/multidir used to cull mid-flight shots (looked like misses). */
  softProjectileCap: 220,
} as const;

/** Dev-only performance sandbox knobs. */
export interface SandboxConfig {
  enabled: boolean;
  enemyCount: number;
  projectileCount: number;
  simHz?: number;
  snapshotHz?: number;
}

export interface PlayerInputPayload {
  seq: number;
  /** Unit move vector (or zero). */
  moveX: number;
  moveY: number;
  /** Unit aim / facing. */
  aimX: number;
  aimY: number;
  /** Reserved action bitfield. */
  flags: number;
}

export interface SnapshotPlayer {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  aimX: number;
  aimY: number;
  hp: number;
  /** Authoritative max HP (upgrades / heal kit). */
  maxHp?: number;
  /**
   * Bit0 disconnected. Bit1 dead. Bit2 junie orbit.
   * Bit3 overdrive burst active. Bit4 shield charges remain.
   */
  flags: number;
  kills: number;
  level?: number;
  killsTowardLevel?: number;
  /** Ms until respawn allowed; 0 if alive or ready now. */
  respawnInMs: number;
  /** Present when junie orbit is unlocked. */
  junieX?: number;
  junieY?: number;
  /** Authoritative move speed for local prediction. */
  moveSpeed?: number;
  /** Air coding agents (world positions). */
  agents?: Array<{ x: number; y: number }>;
  /** WebStorm aura radius when active (0/undefined = off). */
  auraRadius?: number;
  /** Qodana weaken radius when unlocked (0/undefined = off). */
  qodanaRadius?: number;
  /** Remaining Toolbox shield absorb charges. */
  shield?: number;
}

export interface SnapshotEnemy {
  id: number;
  type: number;
  x: number;
  y: number;
  hp: number;
  maxHp?: number;
  /** Collision / draw radius (Memory Leak grows). */
  radius?: number;
  /** Sandbox / legacy; gameplay derives velocity on the client. */
  vx?: number;
  vy?: number;
}

/** Compact live enemy pose (type comes from spawn; velocity keeps client chase smooth). */
export interface SnapshotEnemyPose {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp?: number;
  radius?: number;
  vx?: number;
  vy?: number;
}

export interface SnapshotProjectile {
  id: number;
  /** Owning player id; 0 = none / sandbox. */
  ownerId: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** Compact one-shot combat VFX (pulse / fuse). Marks use markedEnemyIds. */
export interface SnapshotCombatFx {
  /** 1 = pulse ring, 2 = fuse boom. */
  kind: number;
  x: number;
  y: number;
  /** Pulse/fuse radius in world px. */
  radius: number;
}

export interface WorldSnapshot {
  tick: number;
  serverTimeMs: number;
  roomState: RoomLifecycle;
  deadlineFill: number;
  timeLeft: number;
  players: SnapshotPlayer[];
  /**
   * Full enemy stream — sandbox only.
   * Gameplay uses enemySpawns / enemyDespawnIds / enemyUpdates.
   */
  enemies?: SnapshotEnemy[];
  /** New enemies (with type) since last delta, or full set on INITIAL keyframe. */
  enemySpawns?: SnapshotEnemy[];
  enemyDespawnIds?: number[];
  /** Compact poses for all live enemies each gameplay snapshot. */
  enemyUpdates?: SnapshotEnemyPose[];
  /**
   * Full projectile stream — sandbox load tests only.
   * Gameplay uses spawn/despawn deltas below (client integrates ballistics).
   */
  projectiles?: SnapshotProjectile[];
  /** One-shot pulse/fuse rings this tick (TeamCity / explode / ProductionError). */
  combatFx?: SnapshotCombatFx[];
  /** YouTrack (etc.) marked enemy ids this tick. */
  markedEnemyIds?: number[];
  /** Enemies currently taking PyCharm poison DoT. */
  poisonedEnemyIds?: number[];
  /** New bullets since last delta snapshot (or full set on keyframe / INITIAL). */
  projectileSpawns?: SnapshotProjectile[];
  /** Bullet ids removed since last delta snapshot. */
  projectileDespawnIds?: number[];
}

export type ClientMessage =
  | {
      type: 'JOIN_ROOM';
      protocolVersion: number;
      nickname: string;
      sessionToken?: string;
      sandbox?: SandboxConfig;
    }
  | ({ type: 'PLAYER_INPUT' } & PlayerInputPayload)
  | { type: 'SELECT_UPGRADE'; upgradeId: string }
  | { type: 'RESPAWN_REQUEST' }
  | { type: 'PING'; clientTimeMs: number }
  | { type: 'LEAVE_ROOM' }
  | { type: 'SANDBOX_CONFIG'; config: SandboxConfig };

export type ServerMessage =
  | {
      type: 'ROOM_JOINED';
      protocolVersion: number;
      roomId: string;
      playerId: number;
      sessionToken: string;
      worldWidth: number;
      worldHeight: number;
      simHz: number;
      snapshotHz: number;
      sandbox: boolean;
    }
  | {
      type: 'ROOM_STATE';
      roomId: string;
      state: RoomLifecycle;
      playerCount: number;
      maxPlayers: number;
    }
  | { type: 'INITIAL_WORLD_STATE'; snapshot: WorldSnapshot }
  | { type: 'WORLD_SNAPSHOT'; snapshot: WorldSnapshot }
  | {
      type: 'PLAYER_JOINED';
      playerId: number;
      nickname: string;
    }
  | { type: 'PLAYER_LEFT'; playerId: number; reason: string }
  | {
      type: 'PLAYER_DIED';
      playerId: number;
      nickname: string;
      kills: number;
      score: number;
      respawnInMs: number;
    }
  | {
      type: 'PLAYER_RESPAWNED';
      playerId: number;
      x: number;
      y: number;
    }
  | {
      type: 'UPGRADE_AVAILABLE';
      playerId: number;
      level: number;
      choices: Array<{
        id: string;
        product: string;
        title: string;
        blurb: string;
      }>;
      /** Server sim clock deadline; client shows countdown. */
      expiresAtMs: number;
      serverTimeMs: number;
    }
  | {
      type: 'UPGRADE_ACQUIRED';
      playerId: number;
      upgradeId: string;
      level: number;
      acquired: string[];
    }
  | {
      type: 'PONG';
      clientTimeMs: number;
      serverTimeMs: number;
    }
  | {
      type: 'MATCH_ENDED';
      outcome: 'COMPLETED' | 'FAILED';
      timeLeft: number;
      deadlineFill: number;
      players: Array<{
        playerId: number;
        nickname: string;
        kills: number;
        score: number;
        deaths: number;
        level: number;
      }>;
    }
  | {
      type: 'ERROR';
      code: string;
      message: string;
    }
  | {
      type: 'METRICS';
      roomId: string;
      tickMs: number;
      tickP95Ms: number;
      snapshotBytes: number;
      entityCount: number;
      playerCount: number;
      eventLoopLagMs: number;
    };
