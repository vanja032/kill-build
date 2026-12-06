/**
 * Multiplayer upgrade pool — full Solo product set, server-simulated only.
 */

export type MpProductId =
  | 'idea'
  | 'clion'
  | 'junie'
  | 'air'
  | 'pycharm'
  | 'webstorm'
  | 'rider'
  | 'datagrip'
  | 'goland'
  | 'rustrover'
  | 'phpstorm'
  | 'rubymine'
  | 'teamcity'
  | 'youtrack'
  | 'qodana'
  | 'resharper'
  | 'dotmemory'
  | 'dottrace'
  | 'dotcover'
  | 'toolbox';

export interface MpUpgradeCard {
  id: string;
  product: MpProductId;
  title: string;
  blurb: string;
  requires: readonly string[];
}

export interface MpPowers {
  pierce: number;
  fireRateMul: number;
  moveSpeedMul: number;
  overdrive: boolean;
  chain: boolean;
  smartTarget: boolean;
  junieOrbit: boolean;
  junieShoot: boolean;
  junieMulti: boolean;
  airAgents: number;
  poison: boolean;
  poisonStacks: number;
  aura: boolean;
  auraStacks: number;
  critChance: number;
  critMult: number;
  deadlineFillBonus: number;
  parallelExtra: number;
  damageTakenMul: number;
  burstCount: number;
  explodeOnHit: boolean;
  explodeStacks: number;
  teamcityPulse: boolean;
  pulseStacks: number;
  youtrackMark: boolean;
  markStacks: number;
  qodanaWeaken: boolean;
  weakenStacks: number;
  damageAdd: number;
  regen: boolean;
  regenStacks: number;
  cooldownMul: number;
  multidir: number;
  pendingHeal: number;
  shield: number;
}

export const MP_COMBAT = {
  chainRadius: 90,
  chainDamageFactor: 0.6,
  overdriveFireFactor: 0.55,
  overdriveMs: 2500,
  overdriveCooldownMs: 9000,
  junieOrbitRadius: 58,
  junieOrbitSpeed: 2.4,
  junieContactDamage: 1,
  junieContactCooldownMs: 380,
  junieFireRateMs: 520,
  junieBulletSpeed: 440,
  junieRadius: 10,
  airMaxAgents: 4,
  airSpeed: 220,
  airDamage: 1,
  airFireRateMs: 700,
  airBulletSpeed: 400,
  poisonDps: 0.35,
  poisonMs: 2400,
  auraRadius: 78,
  auraDps: 0.5,
  auraTickMs: 250,
  riderCritMult: 2,
  burstGapMs: 55,
  explodeRadius: 70,
  explodeDamage: 2,
  teamcityPulseRadius: 110,
  teamcityPulseDamage: 2,
  teamcityPulseMs: 6500,
  youtrackBonusDamage: 1.5,
  qodanaWeakenMul: 0.75,
  qodanaRadius: 100,
  regenPerSec: 0.2,
  fillPerKill: 0.035,
} as const;

export const MP_PRODUCT_LABEL: Record<MpProductId, string> = {
  idea: 'IntelliJ IDEA',
  clion: 'CLion',
  junie: 'Junie',
  air: 'Air',
  pycharm: 'PyCharm',
  webstorm: 'WebStorm',
  rider: 'Rider',
  datagrip: 'DataGrip',
  goland: 'GoLand',
  rustrover: 'RustRover',
  phpstorm: 'PhpStorm',
  rubymine: 'RubyMine',
  teamcity: 'TeamCity',
  youtrack: 'YouTrack',
  qodana: 'Qodana',
  resharper: 'ReSharper',
  dotmemory: 'dotMemory',
  dottrace: 'dotTrace',
  dotcover: 'dotCover',
  toolbox: 'Toolbox',
};

export const MP_PRODUCT_PURPOSE: Record<MpProductId, string> = {
  idea: 'Java & Kotlin IDE',
  clion: 'C and C++ IDE',
  junie: 'JetBrains coding agent',
  air: 'Agentic coding workspace',
  pycharm: 'Python IDE',
  webstorm: 'JavaScript & TypeScript IDE',
  rider: '.NET IDE',
  datagrip: 'Database IDE',
  goland: 'Go IDE',
  rustrover: 'Rust IDE',
  phpstorm: 'PHP IDE',
  rubymine: 'Ruby IDE',
  teamcity: 'CI/CD server',
  youtrack: 'Issue tracker',
  qodana: 'Code quality platform',
  resharper: '.NET code analysis',
  dotmemory: '.NET memory profiler',
  dottrace: '.NET performance profiler',
  dotcover: '.NET code coverage',
  toolbox: 'JetBrains app manager',
};

function chain(
  product: MpProductId,
  steps: Array<{ id: string; title: string; blurb: string }>,
): MpUpgradeCard[] {
  return steps.map((step, index) => ({
    id: step.id,
    product,
    title: step.title,
    blurb: step.blurb,
    requires: index === 0 ? [] : [steps[index - 1]!.id],
  }));
}

export const MP_UPGRADE_DEFS: readonly MpUpgradeCard[] = [
  ...chain('idea', [
    { id: 'idea-pierce', title: 'Piercing Shot', blurb: 'Bullets penetrate one additional enemy' },
    { id: 'idea-chain', title: 'Chain Reaction', blurb: 'Hits chain damage to a nearby enemy' },
    { id: 'idea-smart', title: 'Smart Targeting', blurb: 'Chains prefer high-threat nearby foes' },
  ]),
  ...chain('clion', [
    { id: 'clion-firerate', title: 'Fast Execution', blurb: 'Increases fire rate' },
    { id: 'clion-movespeed', title: 'Optimized Movement', blurb: 'Increases movement speed' },
    { id: 'clion-overdrive', title: 'Performance Overdrive', blurb: 'Periodic accelerated shooting bursts' },
  ]),
  ...chain('junie', [
    { id: 'junie-orbit', title: 'Orbital Companion', blurb: 'Orbiting orb damages enemies on contact' },
    { id: 'junie-armed', title: 'Autonomous Fire', blurb: 'Orb independently shoots enemies' },
    { id: 'junie-multi', title: 'Multi-Target Protocol', blurb: 'Orb engages multiple targets at once' },
  ]),
  ...chain('air', [
    { id: 'air-agent', title: 'Coding Agent', blurb: 'Deploy an Air coding agent ally' },
    { id: 'air-swarm', title: 'ACP Connect', blurb: 'Hook ACP-compatible agents into the fight' },
    { id: 'air-assault', title: 'Parallel Agents', blurb: 'Run multiple agents side by side' },
  ]),
  ...chain('pycharm', [
    { id: 'pycharm-poison', title: 'Poison Tip', blurb: 'Bullets apply poison damage over time' },
    { id: 'pycharm-toxin', title: 'Toxin Spread', blurb: 'Stronger, longer poison stacks' },
    { id: 'pycharm-plague', title: 'Runtime Plague', blurb: 'Poison ticks hit harder' },
  ]),
  ...chain('webstorm', [
    { id: 'webstorm-aura', title: 'Electric Aura', blurb: 'Damage aura around the player' },
    { id: 'webstorm-static', title: 'Static Field', blurb: 'Wider electric aura' },
    { id: 'webstorm-storm', title: 'Storm Front', blurb: 'Aura deals more damage' },
  ]),
  ...chain('rider', [
    { id: 'rider-crit', title: 'Critical Path', blurb: 'Adds critical hit chance' },
    { id: 'rider-critdmg', title: 'Hot Reload Crits', blurb: 'Critical hits deal more damage' },
    { id: 'rider-execute', title: 'Execute Build', blurb: 'Even higher crit chance' },
  ]),
  ...chain('datagrip', [
    { id: 'datagrip-fill', title: 'Query Kill', blurb: 'More Deadline fill per kill' },
    { id: 'datagrip-query', title: 'Indexed Progress', blurb: 'Further Deadline fill per kill' },
    { id: 'datagrip-pipeline', title: 'ETL Pipeline', blurb: 'Maximum Deadline fill bonus' },
  ]),
  ...chain('goland', [
    { id: 'goland-parallel', title: 'Goroutine Shot', blurb: 'Fire an extra parallel projectile' },
    { id: 'goland-goroutine', title: 'Fan-Out', blurb: 'Another parallel projectile' },
    { id: 'goland-fanout', title: 'Select All', blurb: 'Third parallel projectile' },
  ]),
  ...chain('rustrover', [
    { id: 'rustrover-armor', title: 'Ownership Guard', blurb: 'Take less damage from enemies' },
    { id: 'rustrover-guard', title: 'Borrow Checker', blurb: 'Further damage reduction' },
    { id: 'rustrover-fortress', title: 'Safe Rust', blurb: 'Strongest damage reduction' },
  ]),
  ...chain('phpstorm', [
    { id: 'phpstorm-burst', title: 'Rapid Burst', blurb: 'Fire short projectile bursts' },
    { id: 'phpstorm-rapid', title: 'Composer Burst', blurb: 'Longer rapid bursts' },
    { id: 'phpstorm-salvo', title: 'Salvo Mode', blurb: 'Maximum burst length' },
  ]),
  ...chain('rubymine', [
    { id: 'rubymine-explode', title: 'Explosive Gems', blurb: 'Projectiles explode on hit' },
    { id: 'rubymine-blast', title: 'Blast Radius', blurb: 'Stronger explosion damage' },
    { id: 'rubymine-nuke', title: 'Bundle Bomb', blurb: 'Largest explosive impact' },
  ]),
  ...chain('teamcity', [
    { id: 'teamcity-pulse', title: 'Build Pulse', blurb: 'Periodic area explosions' },
    { id: 'teamcity-build', title: 'CI Blast', blurb: 'Faster build pulses' },
    { id: 'teamcity-deploy', title: 'Deploy Wave', blurb: 'Harder pulse explosions' },
  ]),
  ...chain('youtrack', [
    { id: 'youtrack-mark', title: 'Priority Mark', blurb: 'Mark a priority enemy for bonus damage' },
    { id: 'youtrack-priority', title: 'P1 Focus', blurb: 'Marked foes take more damage' },
    { id: 'youtrack-sprint', title: 'Sprint Board', blurb: 'Keep a mark on the toughest foe' },
  ]),
  ...chain('qodana', [
    { id: 'qodana-weaken', title: 'Code Inspection', blurb: 'Weaken nearby enemies' },
    { id: 'qodana-inspect', title: 'Static Analysis', blurb: 'Stronger nearby weaken' },
    { id: 'qodana-debt', title: 'Quality Gate', blurb: 'Nearby enemies deal and take less' },
  ]),
  ...chain('resharper', [
    { id: 'resharper-damage', title: 'Refactor Damage', blurb: 'Increases base weapon damage' },
    { id: 'resharper-refine', title: 'Code Cleanup', blurb: 'More weapon damage' },
    { id: 'resharper-optimize', title: 'Optimize Usings', blurb: 'Maximum weapon damage bonus' },
  ]),
  ...chain('dotmemory', [
    { id: 'dotmemory-regen', title: 'GC Heal', blurb: 'Slow health regeneration' },
    { id: 'dotmemory-heal', title: 'Heap Recover', blurb: 'Faster regeneration' },
    { id: 'dotmemory-recover', title: 'Snapshot Restore', blurb: 'Strongest regeneration' },
  ]),
  ...chain('dottrace', [
    { id: 'dottrace-cooldown', title: 'Profile Cooldowns', blurb: 'Reduces ability cooldowns' },
    { id: 'dottrace-profile', title: 'Hot Path', blurb: 'Further cooldown reduction' },
    { id: 'dottrace-turbo', title: 'Timeline Turbo', blurb: 'Lowest ability cooldowns' },
  ]),
  ...chain('dotcover', [
    { id: 'dotcover-spread', title: 'Coverage Spread', blurb: 'Shoot in four directions' },
    { id: 'dotcover-omni', title: 'Branch Coverage', blurb: 'Six-way multidirectional fire' },
    { id: 'dotcover-sphere', title: 'Full Coverage', blurb: 'Eight-way multidirectional fire' },
  ]),
  ...chain('toolbox', [
    { id: 'toolbox-heal', title: 'Toolbox Patch', blurb: 'Restore health now' },
    { id: 'toolbox-shield', title: 'Protective Shield', blurb: 'Gain a damage-absorbing shield' },
    { id: 'toolbox-kit', title: 'Maintenance Kit', blurb: 'Heal again and refresh shield' },
  ]),
];

export const MP_UPGRADE_TIMEOUT_MS = 8000;

export const MP_PROGRESSION = {
  killsPerLevel: 7,
  killsPerLevelScale: 0.85,
} as const;

export function killsRequiredForLevel(level: number): number {
  const base = MP_PROGRESSION.killsPerLevel;
  const extra = Math.max(0, level - 1) * MP_PROGRESSION.killsPerLevelScale;
  return Math.max(2, Math.round(base + extra));
}

export function emptyMpPowers(): MpPowers {
  return {
    pierce: 0,
    fireRateMul: 1,
    moveSpeedMul: 1,
    overdrive: false,
    chain: false,
    smartTarget: false,
    junieOrbit: false,
    junieShoot: false,
    junieMulti: false,
    airAgents: 0,
    poison: false,
    poisonStacks: 0,
    aura: false,
    auraStacks: 0,
    critChance: 0,
    critMult: MP_COMBAT.riderCritMult,
    deadlineFillBonus: 0,
    parallelExtra: 0,
    damageTakenMul: 1,
    burstCount: 1,
    explodeOnHit: false,
    explodeStacks: 0,
    teamcityPulse: false,
    pulseStacks: 0,
    youtrackMark: false,
    markStacks: 0,
    qodanaWeaken: false,
    weakenStacks: 0,
    damageAdd: 0,
    regen: false,
    regenStacks: 0,
    cooldownMul: 1,
    multidir: 1,
    pendingHeal: 0,
    shield: 0,
  };
}

export function isMpEligible(id: string, acquired: ReadonlySet<string>): boolean {
  const def = MP_UPGRADE_DEFS.find((d) => d.id === id);
  if (!def || acquired.has(id)) {
    return false;
  }
  return def.requires.every((r) => acquired.has(r));
}

export function listMpEligible(acquired: readonly string[]): MpUpgradeCard[] {
  const owned = new Set(acquired);
  return MP_UPGRADE_DEFS.filter((d) => isMpEligible(d.id, owned));
}

export function pickMpUpgradeChoices(
  acquired: readonly string[],
  count: number,
  random: () => number,
): MpUpgradeCard[] {
  const pool = [...listMpEligible(acquired)];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return pool.slice(0, count);
}

export function deriveMpPowers(acquired: readonly string[]): MpPowers {
  const p = emptyMpPowers();
  for (const id of acquired) {
    switch (id) {
      case 'idea-pierce':
        p.pierce += 1;
        break;
      case 'idea-chain':
        p.chain = true;
        break;
      case 'idea-smart':
        p.smartTarget = true;
        break;
      case 'clion-firerate':
        p.fireRateMul *= 0.85;
        break;
      case 'clion-movespeed':
        p.moveSpeedMul *= 1.12;
        break;
      case 'clion-overdrive':
        p.overdrive = true;
        break;
      case 'junie-orbit':
        p.junieOrbit = true;
        break;
      case 'junie-armed':
        p.junieShoot = true;
        break;
      case 'junie-multi':
        p.junieMulti = true;
        break;
      case 'air-agent':
        p.airAgents = Math.max(p.airAgents, 1);
        break;
      case 'air-swarm':
        p.airAgents = Math.max(p.airAgents, 2);
        break;
      case 'air-assault':
        p.airAgents = Math.max(p.airAgents, 4);
        break;
      case 'pycharm-poison':
      case 'pycharm-toxin':
      case 'pycharm-plague':
        p.poison = true;
        p.poisonStacks += 1;
        break;
      case 'webstorm-aura':
      case 'webstorm-static':
      case 'webstorm-storm':
        p.aura = true;
        p.auraStacks += 1;
        break;
      case 'rider-crit':
        p.critChance += 0.18;
        break;
      case 'rider-critdmg':
        p.critMult += 0.35;
        break;
      case 'rider-execute':
        p.critChance += 0.12;
        break;
      case 'datagrip-fill':
        p.deadlineFillBonus += 0.02;
        break;
      case 'datagrip-query':
        p.deadlineFillBonus += 0.02;
        break;
      case 'datagrip-pipeline':
        p.deadlineFillBonus += 0.025;
        break;
      case 'goland-parallel':
      case 'goland-goroutine':
      case 'goland-fanout':
        p.parallelExtra += 1;
        break;
      case 'rustrover-armor':
        p.damageTakenMul *= 0.82;
        break;
      case 'rustrover-guard':
      case 'rustrover-fortress':
        p.damageTakenMul *= 0.85;
        break;
      case 'phpstorm-burst':
        p.burstCount = Math.max(p.burstCount, 3);
        break;
      case 'phpstorm-rapid':
        p.burstCount = Math.max(p.burstCount, 4);
        break;
      case 'phpstorm-salvo':
        p.burstCount = Math.max(p.burstCount, 5);
        break;
      case 'rubymine-explode':
      case 'rubymine-blast':
      case 'rubymine-nuke':
        p.explodeOnHit = true;
        p.explodeStacks += 1;
        break;
      case 'teamcity-pulse':
      case 'teamcity-build':
      case 'teamcity-deploy':
        p.teamcityPulse = true;
        p.pulseStacks += 1;
        break;
      case 'youtrack-mark':
      case 'youtrack-priority':
      case 'youtrack-sprint':
        p.youtrackMark = true;
        p.markStacks += 1;
        break;
      case 'qodana-weaken':
      case 'qodana-inspect':
      case 'qodana-debt':
        p.qodanaWeaken = true;
        p.weakenStacks += 1;
        break;
      case 'resharper-damage':
      case 'resharper-refine':
      case 'resharper-optimize':
        p.damageAdd += 1;
        break;
      case 'dotmemory-regen':
      case 'dotmemory-heal':
      case 'dotmemory-recover':
        p.regen = true;
        p.regenStacks += 1;
        break;
      case 'dottrace-cooldown':
        p.cooldownMul *= 0.75;
        break;
      case 'dottrace-profile':
      case 'dottrace-turbo':
        p.cooldownMul *= 0.85;
        break;
      case 'dotcover-spread':
        p.multidir = Math.max(p.multidir, 4);
        break;
      case 'dotcover-omni':
        p.multidir = Math.max(p.multidir, 6);
        break;
      case 'dotcover-sphere':
        p.multidir = Math.max(p.multidir, 8);
        break;
      case 'toolbox-heal':
        p.pendingHeal += 2;
        break;
      case 'toolbox-shield':
        p.shield = Math.max(p.shield, 2);
        break;
      case 'toolbox-kit':
        p.pendingHeal += 2;
        p.shield = Math.max(p.shield, 2);
        break;
      default:
        break;
    }
  }
  return p;
}

export function mpStatsFromPowers(powers: MpPowers): {
  moveSpeed: number;
  fireRateMs: number;
  damage: number;
  pierce: number;
} {
  return {
    moveSpeed: 262 * powers.moveSpeedMul,
    fireRateMs: Math.max(80, Math.round(305 * powers.fireRateMul * powers.cooldownMul)),
    damage: 1 + powers.damageAdd,
    pierce: powers.pierce,
  };
}
