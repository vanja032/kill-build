/**
 * catalog — upgrade cards from eligible unique powers (booth education).
 */
import type { ProductId } from '@kill-build/shared';
import { ASSETS } from '../config/assets';
import type { RunState } from '../systems/runState';
import { pickUpgradeChoices } from './pool';
import type { UpgradeDef } from './types';

/** Display names for card titles (official product branding). */
const PRODUCT_LABELS: Record<ProductId, string> = {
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

/** Few-word “what this tool is for” shown above each upgrade box. */
const PRODUCT_PURPOSE: Record<ProductId, string> = {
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

export interface UpgradeCardInfo {
  id: string;
  /** Tool name — main card title. */
  productLabel: string;
  /** Short real-world purpose above the upgrade box. */
  toolPurpose: string;
  /** Power name — subtitle under the tool. */
  powerTitle: string;
  /** Short effect line for the card body. */
  blurb: string;
  accent: number;
  icon: string;
  product: ProductId;
}

function effectLine(def: UpgradeDef): string {
  const lines = def.blurb.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length >= 2) {
    return lines.slice(1).join('\n');
  }
  return def.blurb;
}

function toCard(def: UpgradeDef): UpgradeCardInfo {
  return {
    id: def.id,
    productLabel: PRODUCT_LABELS[def.product] ?? def.product,
    toolPurpose: PRODUCT_PURPOSE[def.product] ?? '',
    powerTitle: def.title,
    blurb: effectLine(def),
    accent: def.accent,
    icon: ASSETS.upgrades[def.icon],
    product: def.product,
  };
}

/** Up to 3 eligible unique powers for this run. */
export function upgradeCardsForRun(run: RunState): UpgradeCardInfo[] {
  return pickUpgradeChoices(run.acquired, 3).map(toCard);
}
