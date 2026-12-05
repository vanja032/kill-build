/**
 * Tunable gameplay numbers (D-008).
 * Draft booth defaults — lock via Decision Log after playtest (Q-001…Q-003).
 */

/** Landscape booth canvas (D-017). */
export const GAME = {
  width: 1280,
  height: 720,
  durationSeconds: 120,
} as const;

/** Draft values — not final balance. */
export const PLAYER = {
  maxHp: 5,
  moveSpeed: 260,
  damage: 1,
  fireRateMs: 280,
  size: 36,
  color: 0x3d8bfd,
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
  /** Stick / keyboard dead zone before aim or move counts. */
  deadZone: 12,
  stickRadius: 72,
  stickMargin: 36,
} as const;
