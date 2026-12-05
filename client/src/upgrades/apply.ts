/**
 * apply — bump one upgrade stack (cap 3) and refresh derived player stats.
 */
import type { UpgradeId } from '@kill-build/shared';
import { UPGRADES } from '../config/constants';
import type { RunState } from '../systems/runState';
import { clionStatsFromRun } from './clion';

export type UpgradeStack = 0 | 1 | 2 | 3;

/**
 * Increment the chosen product stack (max {@link UPGRADES.maxStack}) and
 * rewrite CLion-derived player fields on the run. Caller syncs live entities.
 */
export function applyUpgrade(run: RunState, id: UpgradeId): RunState {
  const current = run.upgrades[id];
  const next = Math.min(UPGRADES.maxStack, current + 1) as UpgradeStack;

  const upgrades = { ...run.upgrades, [id]: next };
  const withStack: RunState = { ...run, upgrades };

  const clion = clionStatsFromRun(withStack);
  return {
    ...withStack,
    player: {
      ...withStack.player,
      moveSpeed: clion.moveSpeed,
      fireRateMs: clion.fireRateMs,
    },
  };
}
