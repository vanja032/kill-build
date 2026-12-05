/**
 * runState — single live RunState store for the active booth session (D-013).
 */
import type { UpgradeId } from '@kill-build/shared';
import { DEADLINE, GAME, PLAYER, PROGRESSION } from '../config/constants';
import { derivePowers, emptyPowers } from '../upgrades/powers';
import type { PlayerPowers } from '../upgrades/types';

export type RunPhase = 'menu' | 'playing' | 'upgrade' | 'gameover';

export interface PlayerLive {
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  moveSpeed: number;
  damage: number;
  fireRateMs: number;
  /** Absorbs contact damage before HP. */
  shield: number;
}

export interface RunState {
  phase: RunPhase;
  timeLeft: number;
  deadlineFill: number;
  player: PlayerLive;
  kills: number;
  killsTowardLevel: number;
  level: number;
  /** Unique powers unlocked this run (order = unlock history). */
  acquired: UpgradeId[];
  /** Cached derived combat profile. */
  powers: PlayerPowers;
}

export function createInitialRunState(): RunState {
  const powers = emptyPowers();
  return {
    phase: 'menu',
    timeLeft: GAME.durationSeconds,
    deadlineFill: 0,
    player: {
      hp: PLAYER.maxHp,
      maxHp: PLAYER.maxHp,
      x: 0,
      y: 0,
      moveSpeed: PLAYER.moveSpeed,
      damage: PLAYER.damage,
      fireRateMs: PLAYER.fireRateMs,
      shield: 0,
    },
    kills: 0,
    killsTowardLevel: 0,
    level: 1,
    acquired: [],
    powers,
  };
}

/** Refresh powers cache (e.g. after load). */
export function withDerivedPowers(run: RunState): RunState {
  return { ...run, powers: derivePowers(run.acquired) };
}

/** Exported so systems can read draft progression without duplicating numbers. */
export const draftProgression = {
  killsPerLevel: PROGRESSION.killsPerLevel,
  killsPerLevelScale: PROGRESSION.killsPerLevelScale,
  fillPerKill: DEADLINE.fillPerKill,
} as const;
