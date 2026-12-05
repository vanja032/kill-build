/**
 * junie — Lv1 orbit companion (no guns); Lv2+ arms the drone.
 */
import { UPGRADES } from '../config/constants';
import type { RunState } from '../systems/runState';

/** Companion is present from the first Junie pick. */
export function junieEnabled(run: RunState): boolean {
  return run.upgrades.junie > 0;
}

/** Shooting unlocks on the second Junie pick (stack ≥ 2). */
export function junieCanShoot(run: RunState): boolean {
  return run.upgrades.junie >= 2;
}

/** Drone fire interval; scales with shoot level (stack − 1). */
export function junieFireRateMs(run: RunState): number {
  const shootLevel = Math.max(1, run.upgrades.junie - 1);
  return Math.max(140, Math.round(UPGRADES.junie.fireRateMs / shootLevel));
}
