/**
 * Static audit: pool eligibility, derivePowers, applyUpgrade instant heal/shield.
 * Run from client/: npx tsx scripts/verify-upgrades.ts
 */
import { PLAYER } from '../src/config/constants';
import { applyUpgrade } from '../src/upgrades/apply';
import { UPGRADE_DEFS } from '../src/upgrades/defs';
import { canAcquire, listEligible } from '../src/upgrades/pool';
import {
  applyPowersToPlayerStats,
  derivePowers,
  emptyPowers,
} from '../src/upgrades/powers';
import { createInitialRunState } from '../src/systems/runState';

const products = new Map<string, typeof UPGRADE_DEFS>();
for (const d of UPGRADE_DEFS) {
  const list = products.get(d.product) ?? [];
  list.push(d);
  products.set(d.product, list as typeof UPGRADE_DEFS);
}

let fails = 0;
const fail = (msg: string): void => {
  fails += 1;
  console.error('FAIL:', msg);
};

if (UPGRADE_DEFS.length !== 60) {
  fail(`expected 60 upgrades (20×3), got ${UPGRADE_DEFS.length}`);
}
if (products.size !== 20) {
  fail(`expected 20 products, got ${products.size}`);
}

const empty = createInitialRunState();
const eligible0 = new Set(listEligible(empty.acquired).map((d) => d.id));
for (const [, steps] of products) {
  if (!eligible0.has(steps[0]!.id)) {
    fail(`step-1 ${steps[0]!.id} should be eligible at start`);
  }
  if (eligible0.has(steps[1]!.id) || eligible0.has(steps[2]!.id)) {
    fail(`advanced ${steps[1]!.id}/${steps[2]!.id} must not be eligible at start`);
  }
}

for (const [product, steps] of products) {
  let acquired: string[] = [];
  for (let i = 0; i < steps.length; i += 1) {
    const id = steps[i]!.id;
    if (!canAcquire(acquired, id)) {
      fail(`${product}: cannot acquire ${id} after ${acquired.join(',')}`);
    }
    let run = {
      ...createInitialRunState(),
      acquired: [...acquired],
      powers: derivePowers(acquired),
    };
    run = applyUpgrade(run, id);
    acquired = run.acquired;
    const healOnCard = steps[i]!.effects
      .filter((e) => e.type === 'heal')
      .reduce((s, e) => s + (e.type === 'heal' ? e.amount : 0), 0);
    if (run.powers.pendingHeal !== healOnCard) {
      fail(`${id}: pendingHeal=${run.powers.pendingHeal} expected ${healOnCard}`);
    }
    if (i + 1 < steps.length && !canAcquire(acquired, steps[i + 1]!.id)) {
      fail(`${product}: ${steps[i + 1]!.id} not eligible after ${id}`);
    }
  }
  const full = derivePowers(steps.map((s) => s.id));
  const stats = applyPowersToPlayerStats(full);
  if (!(stats.moveSpeed > 0 && stats.fireRateMs >= 80 && stats.damage >= PLAYER.damage)) {
    fail(`${product}: bad stats ${JSON.stringify(stats)}`);
  }
}

{
  let run = createInitialRunState();
  run = applyUpgrade(run, 'toolbox-heal');
  if (run.powers.pendingHeal !== 2) {
    fail('toolbox-heal should grant pendingHeal 2');
  }
  run.powers.pendingHeal = 0;
  run = applyUpgrade(run, 'idea-pierce');
  if (run.powers.pendingHeal !== 0) {
    fail(`idea-pierce after toolbox-heal re-healed (${run.powers.pendingHeal})`);
  }
  if (run.powers.pierce !== 1) {
    fail('idea-pierce did not set pierce');
  }
}

{
  let run = createInitialRunState();
  run = applyUpgrade(run, 'toolbox-heal');
  run.powers.pendingHeal = 0;
  run = applyUpgrade(run, 'toolbox-shield');
  if (run.player.shield < 2) {
    fail('toolbox-shield should grant shield 2');
  }
  run.player.shield = 0;
  run.powers.shield = 0;
  run = applyUpgrade(run, 'resharper-damage');
  if (run.player.shield !== 0) {
    fail(`resharper after spent shield refreshed shield to ${run.player.shield}`);
  }
  // Kit should refresh shield.
  run = applyUpgrade(run, 'toolbox-kit');
  if (run.player.shield < 2) {
    fail(`toolbox-kit should refresh shield, got ${run.player.shield}`);
  }
  if (run.powers.pendingHeal !== 2) {
    fail(`toolbox-kit should grant heal 2, got ${run.powers.pendingHeal}`);
  }
}

const checks: Record<string, (p: ReturnType<typeof derivePowers>) => boolean> = {
  idea: (p) => p.pierce >= 1 && p.chain && p.smartTarget,
  clion: (p) => p.fireRateMul < 1 && p.moveSpeedMul > 1 && p.overdrive,
  junie: (p) => p.junieOrbit && p.junieShoot && p.junieMulti,
  air: (p) => p.airAgents === 4,
  pycharm: (p) => p.poison && p.poisonStacks === 3,
  webstorm: (p) => p.aura && p.auraStacks === 3,
  rider: (p) => p.critChance > 0 && p.critMult > 2,
  datagrip: (p) => p.deadlineFillBonus > 0.05,
  goland: (p) => p.parallelExtra === 3,
  rustrover: (p) => p.damageTakenMul < 0.7,
  phpstorm: (p) => p.burstCount === 5,
  rubymine: (p) => p.explodeOnHit && p.explodeStacks === 3,
  teamcity: (p) => p.teamcityPulse && p.pulseStacks === 3,
  youtrack: (p) => p.youtrackMark && p.markStacks === 3,
  qodana: (p) => p.qodanaWeaken && p.weakenStacks === 3,
  resharper: (p) => p.damageAdd === 3,
  dotmemory: (p) => p.regen && p.regenStacks === 3,
  dottrace: (p) => p.cooldownMul < 0.6,
  dotcover: (p) => p.multidir === 8,
  toolbox: () => true,
};

for (const [product, steps] of products) {
  const p = derivePowers(steps.map((s) => s.id));
  const fn = checks[product];
  if (!fn) {
    fail(`missing check for ${product}`);
    continue;
  }
  if (!fn(p)) {
    fail(`${product} full-chain profile failed`);
  }
}

const z = emptyPowers();
if (z.pierce !== 0 || z.burstCount !== 1 || z.multidir !== 1) {
  fail('emptyPowers baseline wrong');
}

if (fails > 0) {
  console.error(`\n${fails} failure(s)`);
  process.exit(1);
}
console.log(
  `OK: ${UPGRADE_DEFS.length} upgrades / ${products.size} products — pool, derive, apply heal/shield regressions pass`,
);
