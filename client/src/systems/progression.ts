/**
 * progression — kill → level / deadline fill (draft curve).
 */
import { draftProgression, type RunState } from './runState';

export interface KillResult {
  state: RunState;
  leveledUp: boolean;
}

/** Kills needed to level from the current level (draft). */
export function killsRequiredForLevel(level: number): number {
  const base = draftProgression.killsPerLevel;
  const extra = Math.max(0, level - 1) * draftProgression.killsPerLevelScale;
  return Math.max(2, Math.round(base + extra));
}

/**
 * Register one kill: bump kills, fill, and level progress.
 */
export function registerKill(state: RunState): KillResult {
  const fillBonus = state.powers.deadlineFillBonus;
  const fill = Math.min(
    1,
    Math.max(0, state.deadlineFill + draftProgression.fillPerKill + fillBonus),
  );

  let killsTowardLevel = state.killsTowardLevel + 1;
  let level = state.level;
  let leveledUp = false;
  const need = killsRequiredForLevel(level);

  if (killsTowardLevel >= need) {
    killsTowardLevel = 0;
    level += 1;
    leveledUp = true;
  }

  return {
    state: {
      ...state,
      kills: state.kills + 1,
      killsTowardLevel,
      level,
      deadlineFill: fill,
    },
    leveledUp,
  };
}
