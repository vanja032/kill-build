/**
 * clion — CLion: fire rate & move speed from stack vs base PLAYER.
 */
import { PLAYER, UPGRADES } from '../config/constants';
import type { RunState } from '../systems/runState';

export interface ClionStats {
  moveSpeed: number;
  fireRateMs: number;
}

/** Recompute CLion-buffed stats from current stack (idempotent). */
export function clionStatsFromRun(run: RunState): ClionStats {
  const stack = run.upgrades.clion;
  let moveSpeed = PLAYER.moveSpeed;
  let fireRateMs = PLAYER.fireRateMs;
  for (let i = 0; i < stack; i += 1) {
    moveSpeed *= UPGRADES.clionMoveSpeedFactor;
    fireRateMs *= UPGRADES.clionFireRateFactor;
  }
  return {
    moveSpeed: Math.round(moveSpeed),
    fireRateMs: Math.max(80, Math.round(fireRateMs)),
  };
}
