/**
 * Tunable gameplay numbers (D-008).
 * Draft booth defaults — lock via Decision Log after playtest (Q-001…Q-003).
 */

export const GAME = {
  width: 720,
  height: 1280,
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
  /** Minimum drag distance (px) before a direction is accepted. */
  deadZone: 18,
} as const;
