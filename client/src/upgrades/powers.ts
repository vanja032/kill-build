/**
 * Derive aggregated PlayerPowers from acquired unique upgrade IDs.
 */
import { PLAYER, UPGRADES } from '../config/constants';
import { getUpgradeDef } from './defs';
import type { PlayerPowers } from './types';

export function emptyPowers(): PlayerPowers {
  return {
    pierce: 0,
    chain: false,
    smartTarget: false,
    fireRateMul: 1,
    moveSpeedMul: 1,
    overdrive: false,
    junieOrbit: false,
    junieShoot: false,
    junieMulti: false,
    airAgents: 0,
    poison: false,
    aura: false,
    critChance: 0,
    critMult: UPGRADES.riderCritMult,
    deadlineFillBonus: 0,
    parallelExtra: 0,
    damageTakenMul: 1,
    burstCount: 1,
    explodeOnHit: false,
    teamcityPulse: false,
    youtrackMark: false,
    qodanaWeaken: false,
    damageAdd: 0,
    regen: false,
    cooldownMul: 1,
    multidir: 1,
    pendingHeal: 0,
    shield: 0,
    poisonStacks: 0,
    auraStacks: 0,
    explodeStacks: 0,
    pulseStacks: 0,
    markStacks: 0,
    weakenStacks: 0,
    regenStacks: 0,
  };
}

export function derivePowers(acquired: readonly string[]): PlayerPowers {
  const p = emptyPowers();
  let poisonStacks = 0;
  let auraStacks = 0;
  let explodeStacks = 0;
  let pulseStacks = 0;
  let markStacks = 0;
  let weakenStacks = 0;
  let regenStacks = 0;

  for (const id of acquired) {
    const def = getUpgradeDef(id);
    if (!def) {
      continue;
    }
    for (const effect of def.effects) {
      switch (effect.type) {
        case 'pierce':
          p.pierce += effect.amount;
          break;
        case 'chain':
          p.chain = true;
          break;
        case 'smartTarget':
          p.smartTarget = true;
          break;
        case 'fireRateMul':
          p.fireRateMul *= effect.factor;
          break;
        case 'moveSpeedMul':
          p.moveSpeedMul *= effect.factor;
          break;
        case 'overdrive':
          p.overdrive = true;
          break;
        case 'junieOrbit':
          p.junieOrbit = true;
          break;
        case 'junieShoot':
          p.junieShoot = true;
          break;
        case 'junieMulti':
          p.junieMulti = true;
          break;
        case 'airAgents':
          p.airAgents = Math.max(p.airAgents, effect.count);
          break;
        case 'poison':
          poisonStacks += 1;
          p.poison = true;
          break;
        case 'aura':
          auraStacks += 1;
          p.aura = true;
          break;
        case 'critChance':
          p.critChance += effect.amount;
          break;
        case 'critMult':
          p.critMult += effect.amount;
          break;
        case 'deadlineFill':
          p.deadlineFillBonus += effect.amount;
          break;
        case 'parallelShots':
          p.parallelExtra += effect.extra;
          break;
        case 'damageTakenMul':
          p.damageTakenMul *= effect.factor;
          break;
        case 'burst':
          p.burstCount = Math.max(p.burstCount, effect.count);
          break;
        case 'explodeOnHit':
          explodeStacks += 1;
          p.explodeOnHit = true;
          break;
        case 'teamcityPulse':
          pulseStacks += 1;
          p.teamcityPulse = true;
          break;
        case 'youtrackMark':
          markStacks += 1;
          p.youtrackMark = true;
          break;
        case 'qodanaWeaken':
          weakenStacks += 1;
          p.qodanaWeaken = true;
          break;
        case 'damageAdd':
          p.damageAdd += effect.amount;
          break;
        case 'regen':
          regenStacks += 1;
          p.regen = true;
          break;
        case 'cooldownMul':
          p.cooldownMul *= effect.factor;
          break;
        case 'multidir':
          p.multidir = Math.max(p.multidir, effect.directions);
          break;
        case 'heal':
          p.pendingHeal += effect.amount;
          break;
        case 'shield':
          p.shield = Math.max(p.shield, effect.amount);
          break;
        default:
          break;
      }
    }
  }

  p.poisonStacks = poisonStacks;
  p.auraStacks = auraStacks;
  p.explodeStacks = explodeStacks;
  p.pulseStacks = pulseStacks;
  p.markStacks = markStacks;
  p.weakenStacks = weakenStacks;
  p.regenStacks = regenStacks;
  return p;
}

export function applyPowersToPlayerStats(powers: PlayerPowers): {
  moveSpeed: number;
  fireRateMs: number;
  damage: number;
} {
  return {
    moveSpeed: PLAYER.moveSpeed * powers.moveSpeedMul,
    fireRateMs: Math.max(80, Math.round(PLAYER.fireRateMs * powers.fireRateMul)),
    damage: PLAYER.damage + powers.damageAdd,
  };
}

export function hasPower(acquired: readonly string[], id: string): boolean {
  return acquired.includes(id);
}
