/**
 * Upgrade def + derived combat profile types.
 */
import type { ProductId, UpgradeId } from '@kill-build/shared';
import type { UpgradeIconKey } from '../config/assets';

export type EffectSpec =
  | { type: 'pierce'; amount: number }
  | { type: 'chain' }
  | { type: 'smartTarget' }
  | { type: 'fireRateMul'; factor: number }
  | { type: 'moveSpeedMul'; factor: number }
  | { type: 'overdrive' }
  | { type: 'junieOrbit' }
  | { type: 'junieShoot' }
  | { type: 'junieMulti' }
  | { type: 'airAgents'; count: number }
  | { type: 'poison' }
  | { type: 'aura' }
  | { type: 'critChance'; amount: number }
  | { type: 'critMult'; amount: number }
  | { type: 'deadlineFill'; amount: number }
  | { type: 'parallelShots'; extra: number }
  | { type: 'damageTakenMul'; factor: number }
  | { type: 'burst'; count: number }
  | { type: 'explodeOnHit' }
  | { type: 'teamcityPulse' }
  | { type: 'youtrackMark' }
  | { type: 'qodanaWeaken' }
  | { type: 'damageAdd'; amount: number }
  | { type: 'regen' }
  | { type: 'cooldownMul'; factor: number }
  | { type: 'multidir'; directions: number }
  | { type: 'heal'; amount: number }
  | { type: 'shield'; amount: number };

export interface UpgradeDef {
  id: UpgradeId;
  product: ProductId;
  title: string;
  /** New power description (card body). */
  blurb: string;
  accent: number;
  icon: UpgradeIconKey;
  requires: readonly UpgradeId[];
  effects: readonly EffectSpec[];
}

/** Aggregated combat profile from all acquired powers. */
export interface PlayerPowers {
  pierce: number;
  chain: boolean;
  smartTarget: boolean;
  fireRateMul: number;
  moveSpeedMul: number;
  overdrive: boolean;
  junieOrbit: boolean;
  junieShoot: boolean;
  junieMulti: boolean;
  airAgents: number;
  poison: boolean;
  aura: boolean;
  critChance: number;
  critMult: number;
  deadlineFillBonus: number;
  parallelExtra: number;
  damageTakenMul: number;
  burstCount: number;
  explodeOnHit: boolean;
  teamcityPulse: boolean;
  youtrackMark: boolean;
  qodanaWeaken: boolean;
  damageAdd: number;
  regen: boolean;
  cooldownMul: number;
  multidir: number;
  pendingHeal: number;
  shield: number;
  /** Intensity stacks for scaled draft effects. */
  poisonStacks: number;
  auraStacks: number;
  explodeStacks: number;
  pulseStacks: number;
  markStacks: number;
  weakenStacks: number;
  regenStacks: number;
}
