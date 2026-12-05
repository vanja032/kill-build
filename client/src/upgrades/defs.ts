/**
 * Config-driven unique power registry (20 JetBrains products × 3 steps).
 * Icons: official product SVGs under /assets/upgrades/.
 */
import type { UpgradeDef } from './types';

const A = {
  idea: 0xff9f1c,
  clion: 0x00f0ff,
  junie: 0xff2bd6,
  air: 0x39ff14,
  pycharm: 0x21d789,
  webstorm: 0x00c1d5,
  rider: 0xc70a6e,
  datagrip: 0x3d8cf0,
  goland: 0x3ed5c2,
  rustrover: 0xdea584,
  phpstorm: 0xb345f1,
  rubymine: 0xfc0d1b,
  teamcity: 0x1ec9f1,
  youtrack: 0x4ade80,
  qodana: 0x8b5cf6,
  resharper: 0xfed14c,
  dotmemory: 0xf97316,
  dottrace: 0x38bdf8,
  dotcover: 0xa3e635,
  toolbox: 0x94a3b8,
} as const;

function chain(
  product: UpgradeDef['product'],
  accent: number,
  icon: UpgradeDef['icon'],
  steps: Array<{
    id: string;
    title: string;
    blurb: string;
    effects: UpgradeDef['effects'];
  }>,
): UpgradeDef[] {
  return steps.map((step, index) => ({
    id: step.id,
    product,
    title: step.title,
    blurb: step.blurb,
    accent,
    icon,
    requires: index === 0 ? [] : [steps[index - 1].id],
    effects: step.effects,
  }));
}

export const UPGRADE_DEFS: readonly UpgradeDef[] = [
  ...chain('idea', A.idea, 'idea', [
    {
      id: 'idea-pierce',
      title: 'Piercing Shot',
      blurb: 'IntelliJ IDEA\nBullets penetrate one additional enemy',
      effects: [{ type: 'pierce', amount: 1 }],
    },
    {
      id: 'idea-chain',
      title: 'Chain Reaction',
      blurb: 'IntelliJ IDEA\nHits chain damage to a nearby enemy',
      effects: [{ type: 'chain' }],
    },
    {
      id: 'idea-smart',
      title: 'Smart Targeting',
      blurb: 'IntelliJ IDEA\nChains prefer high-threat nearby foes',
      effects: [{ type: 'smartTarget' }],
    },
  ]),
  ...chain('clion', A.clion, 'clion', [
    {
      id: 'clion-firerate',
      title: 'Fast Execution',
      blurb: 'CLion\nIncreases fire rate',
      effects: [{ type: 'fireRateMul', factor: 0.85 }],
    },
    {
      id: 'clion-movespeed',
      title: 'Optimized Movement',
      blurb: 'CLion\nIncreases movement speed',
      effects: [{ type: 'moveSpeedMul', factor: 1.12 }],
    },
    {
      id: 'clion-overdrive',
      title: 'Performance Overdrive',
      blurb: 'CLion\nPeriodic accelerated shooting bursts',
      effects: [{ type: 'overdrive' }],
    },
  ]),
  ...chain('junie', A.junie, 'junie', [
    {
      id: 'junie-orbit',
      title: 'Orbital Companion',
      blurb: 'Junie\nOrbiting orb damages enemies on contact',
      effects: [{ type: 'junieOrbit' }],
    },
    {
      id: 'junie-armed',
      title: 'Autonomous Fire',
      blurb: 'Junie\nOrb independently shoots enemies',
      effects: [{ type: 'junieShoot' }],
    },
    {
      id: 'junie-multi',
      title: 'Multi-Target Protocol',
      blurb: 'Junie\nOrb engages multiple targets at once',
      effects: [{ type: 'junieMulti' }],
    },
  ]),
  ...chain('air', A.air, 'air', [
    {
      id: 'air-agent',
      title: 'Coding Agent',
      blurb: 'Air\nDeploy an Air coding agent ally',
      effects: [{ type: 'airAgents', count: 1 }],
    },
    {
      id: 'air-swarm',
      title: 'ACP Connect',
      blurb: 'Air\nHook ACP-compatible agents into the fight',
      effects: [{ type: 'airAgents', count: 2 }],
    },
    {
      id: 'air-assault',
      title: 'Parallel Agents',
      blurb: 'Air\nRun multiple agents side by side',
      effects: [{ type: 'airAgents', count: 4 }],
    },
  ]),
  ...chain('pycharm', A.pycharm, 'pycharm', [
    {
      id: 'pycharm-poison',
      title: 'Poison Tip',
      blurb: 'PyCharm\nBullets apply poison damage over time',
      effects: [{ type: 'poison' }],
    },
    {
      id: 'pycharm-toxin',
      title: 'Toxin Spread',
      blurb: 'PyCharm\nStronger, longer poison stacks',
      effects: [{ type: 'poison' }],
    },
    {
      id: 'pycharm-plague',
      title: 'Runtime Plague',
      blurb: 'PyCharm\nPoison ticks hit harder',
      effects: [{ type: 'poison' }],
    },
  ]),
  ...chain('webstorm', A.webstorm, 'webstorm', [
    {
      id: 'webstorm-aura',
      title: 'Electric Aura',
      blurb: 'WebStorm\nDamage aura around the player',
      effects: [{ type: 'aura' }],
    },
    {
      id: 'webstorm-static',
      title: 'Static Field',
      blurb: 'WebStorm\nWider electric aura',
      effects: [{ type: 'aura' }],
    },
    {
      id: 'webstorm-storm',
      title: 'Storm Front',
      blurb: 'WebStorm\nAura deals more damage',
      effects: [{ type: 'aura' }],
    },
  ]),
  ...chain('rider', A.rider, 'rider', [
    {
      id: 'rider-crit',
      title: 'Critical Path',
      blurb: 'Rider\nAdds critical hit chance',
      effects: [{ type: 'critChance', amount: 0.18 }],
    },
    {
      id: 'rider-critdmg',
      title: 'Hot Reload Crits',
      blurb: 'Rider\nCritical hits deal more damage',
      effects: [{ type: 'critMult', amount: 0.35 }],
    },
    {
      id: 'rider-execute',
      title: 'Execute Build',
      blurb: 'Rider\nEven higher crit chance',
      effects: [{ type: 'critChance', amount: 0.12 }],
    },
  ]),
  ...chain('datagrip', A.datagrip, 'datagrip', [
    {
      id: 'datagrip-fill',
      title: 'Query Kill',
      blurb: 'DataGrip\nMore Deadline fill per kill',
      effects: [{ type: 'deadlineFill', amount: 0.02 }],
    },
    {
      id: 'datagrip-query',
      title: 'Indexed Progress',
      blurb: 'DataGrip\nFurther Deadline fill per kill',
      effects: [{ type: 'deadlineFill', amount: 0.02 }],
    },
    {
      id: 'datagrip-pipeline',
      title: 'ETL Pipeline',
      blurb: 'DataGrip\nMaximum Deadline fill bonus',
      effects: [{ type: 'deadlineFill', amount: 0.025 }],
    },
  ]),
  ...chain('goland', A.goland, 'goland', [
    {
      id: 'goland-parallel',
      title: 'Goroutine Shot',
      blurb: 'GoLand\nFire an extra parallel projectile',
      effects: [{ type: 'parallelShots', extra: 1 }],
    },
    {
      id: 'goland-goroutine',
      title: 'Fan-Out',
      blurb: 'GoLand\nAnother parallel projectile',
      effects: [{ type: 'parallelShots', extra: 1 }],
    },
    {
      id: 'goland-fanout',
      title: 'Select All',
      blurb: 'GoLand\nThird parallel projectile',
      effects: [{ type: 'parallelShots', extra: 1 }],
    },
  ]),
  ...chain('rustrover', A.rustrover, 'rustrover', [
    {
      id: 'rustrover-armor',
      title: 'Ownership Guard',
      blurb: 'RustRover\nTake less damage from enemies',
      effects: [{ type: 'damageTakenMul', factor: 0.82 }],
    },
    {
      id: 'rustrover-guard',
      title: 'Borrow Checker',
      blurb: 'RustRover\nFurther damage reduction',
      effects: [{ type: 'damageTakenMul', factor: 0.85 }],
    },
    {
      id: 'rustrover-fortress',
      title: 'Safe Rust',
      blurb: 'RustRover\nStrongest damage reduction',
      effects: [{ type: 'damageTakenMul', factor: 0.85 }],
    },
  ]),
  ...chain('phpstorm', A.phpstorm, 'phpstorm', [
    {
      id: 'phpstorm-burst',
      title: 'Rapid Burst',
      blurb: 'PhpStorm\nFire short projectile bursts',
      effects: [{ type: 'burst', count: 3 }],
    },
    {
      id: 'phpstorm-rapid',
      title: 'Composer Burst',
      blurb: 'PhpStorm\nLonger rapid bursts',
      effects: [{ type: 'burst', count: 4 }],
    },
    {
      id: 'phpstorm-salvo',
      title: 'Salvo Mode',
      blurb: 'PhpStorm\nMaximum burst length',
      effects: [{ type: 'burst', count: 5 }],
    },
  ]),
  ...chain('rubymine', A.rubymine, 'rubymine', [
    {
      id: 'rubymine-explode',
      title: 'Explosive Gems',
      blurb: 'RubyMine\nProjectiles explode on hit',
      effects: [{ type: 'explodeOnHit' }],
    },
    {
      id: 'rubymine-blast',
      title: 'Blast Radius',
      blurb: 'RubyMine\nStronger explosion damage',
      effects: [{ type: 'explodeOnHit' }],
    },
    {
      id: 'rubymine-nuke',
      title: 'Bundle Bomb',
      blurb: 'RubyMine\nLargest explosive impact',
      effects: [{ type: 'explodeOnHit' }],
    },
  ]),
  ...chain('teamcity', A.teamcity, 'teamcity', [
    {
      id: 'teamcity-pulse',
      title: 'Build Pulse',
      blurb: 'TeamCity\nPeriodic area explosions',
      effects: [{ type: 'teamcityPulse' }],
    },
    {
      id: 'teamcity-build',
      title: 'CI Blast',
      blurb: 'TeamCity\nFaster build pulses',
      effects: [{ type: 'teamcityPulse' }],
    },
    {
      id: 'teamcity-deploy',
      title: 'Deploy Wave',
      blurb: 'TeamCity\nHarder pulse explosions',
      effects: [{ type: 'teamcityPulse' }],
    },
  ]),
  ...chain('youtrack', A.youtrack, 'youtrack', [
    {
      id: 'youtrack-mark',
      title: 'Priority Mark',
      blurb: 'YouTrack\nMark a priority enemy for bonus damage',
      effects: [{ type: 'youtrackMark' }],
    },
    {
      id: 'youtrack-priority',
      title: 'P1 Focus',
      blurb: 'YouTrack\nMarked foes take more damage',
      effects: [{ type: 'youtrackMark' }],
    },
    {
      id: 'youtrack-sprint',
      title: 'Sprint Board',
      blurb: 'YouTrack\nKeep a mark on the toughest foe',
      effects: [{ type: 'youtrackMark' }],
    },
  ]),
  ...chain('qodana', A.qodana, 'qodana', [
    {
      id: 'qodana-weaken',
      title: 'Code Inspection',
      blurb: 'Qodana\nWeaken nearby enemies',
      effects: [{ type: 'qodanaWeaken' }],
    },
    {
      id: 'qodana-inspect',
      title: 'Static Analysis',
      blurb: 'Qodana\nStronger nearby weaken',
      effects: [{ type: 'qodanaWeaken' }],
    },
    {
      id: 'qodana-debt',
      title: 'Quality Gate',
      blurb: 'Qodana\nNearby enemies deal and take less',
      effects: [{ type: 'qodanaWeaken' }],
    },
  ]),
  ...chain('resharper', A.resharper, 'resharper', [
    {
      id: 'resharper-damage',
      title: 'Refactor Damage',
      blurb: 'ReSharper\nIncreases base weapon damage',
      effects: [{ type: 'damageAdd', amount: 1 }],
    },
    {
      id: 'resharper-refine',
      title: 'Code Cleanup',
      blurb: 'ReSharper\nMore weapon damage',
      effects: [{ type: 'damageAdd', amount: 1 }],
    },
    {
      id: 'resharper-optimize',
      title: 'Optimize Usings',
      blurb: 'ReSharper\nMaximum weapon damage bonus',
      effects: [{ type: 'damageAdd', amount: 1 }],
    },
  ]),
  ...chain('dotmemory', A.dotmemory, 'dotmemory', [
    {
      id: 'dotmemory-regen',
      title: 'GC Heal',
      blurb: 'dotMemory\nSlow health regeneration',
      effects: [{ type: 'regen' }],
    },
    {
      id: 'dotmemory-heal',
      title: 'Heap Recover',
      blurb: 'dotMemory\nFaster regeneration',
      effects: [{ type: 'regen' }],
    },
    {
      id: 'dotmemory-recover',
      title: 'Snapshot Restore',
      blurb: 'dotMemory\nStrongest regeneration',
      effects: [{ type: 'regen' }],
    },
  ]),
  ...chain('dottrace', A.dottrace, 'dottrace', [
    {
      id: 'dottrace-cooldown',
      title: 'Profile Cooldowns',
      blurb: 'dotTrace\nReduces ability cooldowns',
      effects: [{ type: 'cooldownMul', factor: 0.75 }],
    },
    {
      id: 'dottrace-profile',
      title: 'Hot Path',
      blurb: 'dotTrace\nFurther cooldown reduction',
      effects: [{ type: 'cooldownMul', factor: 0.85 }],
    },
    {
      id: 'dottrace-turbo',
      title: 'Timeline Turbo',
      blurb: 'dotTrace\nLowest ability cooldowns',
      effects: [{ type: 'cooldownMul', factor: 0.85 }],
    },
  ]),
  ...chain('dotcover', A.dotcover, 'dotcover', [
    {
      id: 'dotcover-spread',
      title: 'Coverage Spread',
      blurb: 'dotCover\nShoot in four directions',
      effects: [{ type: 'multidir', directions: 4 }],
    },
    {
      id: 'dotcover-omni',
      title: 'Branch Coverage',
      blurb: 'dotCover\nSix-way multidirectional fire',
      effects: [{ type: 'multidir', directions: 6 }],
    },
    {
      id: 'dotcover-sphere',
      title: 'Full Coverage',
      blurb: 'dotCover\nEight-way multidirectional fire',
      effects: [{ type: 'multidir', directions: 8 }],
    },
  ]),
  ...chain('toolbox', A.toolbox, 'toolbox', [
    {
      id: 'toolbox-heal',
      title: 'Toolbox Patch',
      blurb: 'Toolbox\nRestore health now',
      effects: [{ type: 'heal', amount: 2 }],
    },
    {
      id: 'toolbox-shield',
      title: 'Protective Shield',
      blurb: 'Toolbox\nGain a damage-absorbing shield',
      effects: [{ type: 'shield', amount: 2 }],
    },
    {
      id: 'toolbox-kit',
      title: 'Maintenance Kit',
      blurb: 'Toolbox\nHeal again and refresh shield',
      effects: [
        { type: 'heal', amount: 2 },
        { type: 'shield', amount: 2 },
      ],
    },
  ]),
];

const BY_ID = new Map(UPGRADE_DEFS.map((d) => [d.id, d]));

export function getUpgradeDef(id: string): UpgradeDef | undefined {
  return BY_ID.get(id);
}
