/**
 * Eligible upgrade pool — unique powers, prereqs, no duplicates.
 */
import type { UpgradeId } from '@kill-build/shared';
import { UPGRADE_DEFS } from './defs';
import type { UpgradeDef } from './types';

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function isEligible(def: UpgradeDef, acquired: ReadonlySet<string>): boolean {
  if (acquired.has(def.id)) {
    return false;
  }
  return def.requires.every((req) => acquired.has(req));
}

export function listEligible(acquired: readonly string[]): UpgradeDef[] {
  const owned = new Set(acquired);
  return UPGRADE_DEFS.filter((d) => isEligible(d, owned));
}

/** Up to `count` random eligible cards (fewer if the pool is thin). */
export function pickUpgradeChoices(
  acquired: readonly string[],
  count = 3,
): UpgradeDef[] {
  return shuffle(listEligible(acquired)).slice(0, count);
}

export function canAcquire(acquired: readonly string[], id: UpgradeId): boolean {
  const def = UPGRADE_DEFS.find((d) => d.id === id);
  if (!def) {
    return false;
  }
  return isEligible(def, new Set(acquired));
}
