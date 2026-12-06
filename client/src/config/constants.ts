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
  moveSpeed: 262,
  damage: 1,
  fireRateMs: 305,
  size: 36,
  color: 0x00f0ff,
  /** How quickly velocity approaches the stick target (higher = less ice). */
  accel: 9.5,
  /** Coast friction when stick released (lower = longer slide). */
  friction: 2.6,
} as const;

export const PROGRESSION = {
  /** Kills needed per level-up (early game). Draft — slower booth pacing. */
  killsPerLevel: 7,
  /** Extra kills required per level after the first few. */
  killsPerLevelScale: 0.85,
} as const;

export const DEADLINE = {
  /** Q-003 draft: fill added per kill toward 1.0. */
  fillPerKill: 0.035,
} as const;

export const SCORING = {
  /** Q-001 draft: combined formula. */
  pointsPerKill: 10,
  pointsPerSecondLeftIfSaved: 50,
} as const;

export const TOUCH = {
  /** Dead zone from finger-down origin before aim/move counts. */
  deadZone: 22,
  /** Kept for pad API; direction is unit-length past the dead zone. */
  maxRadius: 120,
} as const;

/** Draft spawn / difficulty curve — scale by player level + elapsed time. */
export const SPAWN = {
  baseIntervalMs: 1025,
  minIntervalMs: 380,
  /** Interval shrink per player level. */
  intervalPerLevelMs: 62,
  /** Extra shrink per elapsed minute. */
  intervalPerMinuteMs: 80,
  maxLive: 52,
  seedBugs: 5,
  seedTechDebt: 2,
} as const;

/** Draft upgrade / power tunables. */
export const UPGRADES = {
  junie: {
    size: 18,
    color: 0xff2bd6,
    orbitRadius: 58,
    orbitSpeed: 2.4,
    damage: 1,
    contactCooldownMs: 380,
    fireRateMs: 520,
    bulletSpeed: 440,
  },
  air: {
    maxAgents: 4,
    size: 14,
    color: 0x39ff14,
    speed: 220,
    damage: 1,
    fireRateMs: 700,
    bulletSpeed: 400,
  },
  clionFireRateFactor: 0.85,
  clionMoveSpeedFactor: 1.12,
  clionOverdriveFireFactor: 0.55,
  clionOverdriveMs: 2500,
  clionOverdriveCooldownMs: 9000,
  ideaPierce: 1,
  ideaChainRadius: 90,
  ideaChainDamageFactor: 0.6,
  pycharmPoisonDps: 0.35,
  pycharmPoisonMs: 2400,
  webstormAuraRadius: 78,
  webstormAuraDps: 0.5,
  riderCritChance: 0.18,
  riderCritMult: 2,
  riderCritChanceStep: 0.1,
  riderCritMultStep: 0.35,
  datagripFillBonus: 0.02,
  golandExtraShots: 1,
  rustroverDamageTaken: 0.82,
  phpstormBurstCount: 3,
  phpstormBurstGapMs: 55,
  rubymineExplosionRadius: 70,
  rubymineExplosionDamage: 2,
  teamcityPulseRadius: 110,
  teamcityPulseDamage: 2,
  teamcityPulseMs: 6500,
  youtrackBonusDamage: 1.5,
  qodanaWeakenMul: 0.75,
  qodanaRadius: 100,
  resharperDamageBonus: 1,
  dotmemoryRegenPerSec: 0.2,
  dottraceCooldownFactor: 0.75,
  dotcoverDirections: 4,
  toolboxHeal: 2,
  toolboxShield: 2,
} as const;
