/**
 * scoring — pure score helpers (Q-001 draft combined formula).
 */
import { SCORING } from '../config/constants';

export interface ScoreInput {
  kills: number;
  timeLeft: number;
  saved: boolean;
}

/**
 * Draft: kills × 10 + (seconds left × 50 only if deadline saved).
 */
export function computeScore(input: ScoreInput): number {
  const killPoints = input.kills * SCORING.pointsPerKill;
  const timeBonus = input.saved
    ? Math.max(0, input.timeLeft) * SCORING.pointsPerSecondLeftIfSaved
    : 0;
  return killPoints + timeBonus;
}
