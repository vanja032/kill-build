/**
 * apply — unlock one unique power and refresh derived player stats.
 */
import type { UpgradeId } from '@kill-build/shared';
import type { RunState } from '../systems/runState';
import { getUpgradeDef } from './defs';
import { canAcquire } from './pool';
import { applyPowersToPlayerStats, derivePowers } from './powers';

/**
 * Append a unique upgrade id (once) and rewrite combat stats from all powers.
 * Instant heal/shield apply only for effects on THIS pick (not re-derived forever).
 */
export function applyUpgrade(run: RunState, id: UpgradeId): RunState {
  if (!canAcquire(run.acquired, id) || run.acquired.includes(id)) {
    return run;
  }

  const acquired = [...run.acquired, id];
  const powers = derivePowers(acquired);
  const stats = applyPowersToPlayerStats(powers);

  // Heal/shield are one-shot on the card that grants them. derivePowers still
  // sums historical heals into pendingHeal / max shield — strip that so later
  // picks (e.g. IDEA after Toolbox) do not re-heal or refresh a spent shield.
  let pendingHeal = 0;
  let shieldGain = 0;
  const picked = getUpgradeDef(id);
  if (picked) {
    for (const effect of picked.effects) {
      if (effect.type === 'heal') {
        pendingHeal += effect.amount;
      } else if (effect.type === 'shield') {
        shieldGain = Math.max(shieldGain, effect.amount);
      }
    }
  }
  powers.pendingHeal = pendingHeal;
  powers.shield = shieldGain > 0 ? Math.max(run.player.shield, shieldGain) : run.player.shield;

  return {
    ...run,
    acquired,
    powers,
    player: {
      ...run.player,
      moveSpeed: stats.moveSpeed,
      fireRateMs: stats.fireRateMs,
      damage: stats.damage,
      shield: powers.shield,
    },
  };
}
