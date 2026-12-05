/**
 * progression — pure kill → level / deadline fill updates (Q-002 / Q-003 draft).
 */
import { draftProgression, type RunState } from './runState';

export interface KillResult {
  state: RunState;
  leveledUp: boolean;
}

/**
 * Register one kill: bump kills, fill, and level progress.
 */
export function registerKill(state: RunState): KillResult {
  const fill = Math.min(
    1,
    Math.max(0, state.deadlineFill + draftProgression.fillPerKill),
  );

  let killsTowardLevel = state.killsTowardLevel + 1;
  let level = state.level;
  let leveledUp = false;

  if (killsTowardLevel >= draftProgression.killsPerLevel) {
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
