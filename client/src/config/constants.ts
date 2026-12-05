/**
 * Tunable gameplay numbers (D-008).
 * Draft booth defaults — lock via Decision Log after playtest (Q-001…Q-003).
 */

/**
 * Run timing + world size. Viewport is dynamic; camera follows player in a larger arena.
 */
export const GAME = {
  durationSeconds: 120,
  /** Inset inside the world rect for neon frame / wrap. */
  arenaInset: 4,
  /**
   * World (arena) size vs the viewport at run start.
   * Player stays screen-centered; camera pans over this larger space.
   */
  worldScale: 3,
  worldMinWidth: 2400,
  worldMinHeight: 1400,
} as const;

/** Draft values — not final balance. */
export const PLAYER = {
  maxHp: 5,
  moveSpeed: 280,
  damage: 1,
  fireRateMs: 280,
  size: 36,
  color: 0x00f0ff,
} as const;

export const PROGRESSION = {
  /** Q-002 draft: kills needed per level-up. */
  killsPerLevel: 8,
} as const;

export const DEADLINE = {
  /** Q-003 draft: fill added per kill toward 1.0. */
  fillPerKill: 0.04,
} as const;

export const SCORING = {
  /** Q-001 draft: combined formula. */
  pointsPerKill: 10,
  pointsPerSecondLeftIfSaved: 50,
} as const;

export const TOUCH = {
  /** Dead zone from finger-down origin before aim/move counts. */
  deadZone: 14,
  /** Kept for pad API; direction is unit-length past the dead zone. */
  maxRadius: 120,
} as const;

/** Draft upgrade stack tunables (MVP-5) — lock after playtest. */
export const UPGRADES = {
  maxStack: 3,
  /** IDEA: pierceLeft on player bullets = stack level. */
  ideaPiercePerStack: 1,
  /** CLion: multiply base fireRateMs by this^stack (lower = faster). */
  clionFireRateFactor: 0.88,
  /** CLion: multiply base moveSpeed by this^stack. */
  clionMoveSpeedFactor: 1.08,
  junie: {
    size: 18,
    color: 0xff2bd6,
    orbitRadius: 58,
    orbitSpeed: 2.4,
    damage: 1,
    /**
     * Base drone fire interval once armed (stack ≥ 2).
     * Divided by (stack − 1).
     */
    fireRateMs: 520,
    bulletSpeed: 440,
  },
} as const;
