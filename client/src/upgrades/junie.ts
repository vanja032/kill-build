/**
 * junie — unique powers: orbit → shoot → multi-target.
 */
import { UPGRADES } from '../config/constants';
import type { RunState } from '../systems/runState';

export function junieEnabled(run: RunState): boolean {
  return run.powers.junieOrbit;
}

export function junieCanShoot(run: RunState): boolean {
  return run.powers.junieShoot;
}

export function junieMultiTarget(run: RunState): boolean {
  return run.powers.junieMulti;
}

export function junieFireRateMs(run: RunState): number {
  const base = UPGRADES.junie.fireRateMs * run.powers.cooldownMul;
  if (run.powers.junieMulti) {
    return Math.max(140, Math.round(base * 0.7));
  }
  return Math.max(140, Math.round(base));
}
