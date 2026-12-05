/**
 * apply — unlock one unique power and refresh derived player stats.
 */
import type { UpgradeId } from '@kill-build/shared';
import type { RunState } from '../systems/runState';
import { canAcquire } from './pool';
import { applyPowersToPlayerStats, derivePowers } from './powers';

/**
 * Append a unique upgrade id (once) and rewrite combat stats from all powers.
 * Instant heal/shield from Toolbox-style effects are applied by the caller on the live player.
 */
export function applyUpgrade(run: RunState, id: UpgradeId): RunState {
  if (!canAcquire(run.acquired, id) || run.acquired.includes(id)) {
    return run;
  }

  const acquired = [...run.acquired, id];
  const powers = derivePowers(acquired);
  const stats = applyPowersToPlayerStats(powers);

  return {
    ...run,
    acquired,
    powers,
    player: {
      ...run.player,
      moveSpeed: stats.moveSpeed,
      fireRateMs: stats.fireRateMs,
      damage: stats.damage,
      shield: Math.max(run.player.shield, powers.shield),
    },
  };
}
