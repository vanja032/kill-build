/**
 * runState — single live RunState store for the active booth session (D-013).
 * Populated fully in later MVP tasks; skeleton export for shared ownership.
 */
import type { UpgradeId } from '@kill-build/shared';
import { DEADLINE, GAME, PLAYER, PROGRESSION } from '../config/constants';

export type RunPhase = 'menu' | 'playing' | 'upgrade' | 'gameover';

export interface PlayerLive {
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  moveSpeed: number;
  damage: number;
  fireRateMs: number;
}

export interface RunState {
  phase: RunPhase;
  timeLeft: number;
  deadlineFill: number;
  player: PlayerLive;
  kills: number;
  killsTowardLevel: number;
  level: number;
  upgrades: Record<UpgradeId, 0 | 1 | 2 | 3>;
}

export function createInitialRunState(): RunState {
  return {
    phase: 'menu',
    timeLeft: GAME.durationSeconds,
    deadlineFill: 0,
    player: {
      hp: PLAYER.maxHp,
      maxHp: PLAYER.maxHp,
      x: GAME.width / 2,
      y: GAME.height / 2,
      moveSpeed: PLAYER.moveSpeed,
      damage: PLAYER.damage,
      fireRateMs: PLAYER.fireRateMs,
    },
    kills: 0,
    killsTowardLevel: 0,
    level: 1,
    upgrades: { idea: 0, clion: 0, junie: 0 },
  };
}

/** Exported so systems can read draft progression without duplicating numbers. */
export const draftProgression = {
  killsPerLevel: PROGRESSION.killsPerLevel,
  fillPerKill: DEADLINE.fillPerKill,
} as const;
