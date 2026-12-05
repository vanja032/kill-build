/**
 * catalog — upgrade cards from eligible unique powers (booth education).
 */
import type { ProductId } from '@kill-build/shared';
import { ASSETS } from '../config/assets';
import type { RunState } from '../systems/runState';
import { pickUpgradeChoices } from './pool';
import { getUpgradeDef } from './defs';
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

/** Longer booth education copy shown after a product upgrade is picked. */
const PRODUCT_ABOUT: Record<ProductId, string> = {
  idea:
    'IntelliJ IDEA is the flagship JetBrains IDE for Java and Kotlin. It brings deep code insight, refactorings, and frameworks support so you ship reliable JVM apps faster.',
  clion:
    'CLion is the JetBrains IDE for C and C++. It helps with CMake projects, debugging, and code analysis so native development stays productive and clear.',
  junie:
    'Junie is JetBrains’ coding agent. It works inside your IDE to help implement tasks, explore code, and keep changes reviewable in your normal workflow.',
  air:
    'Air is JetBrains’ agentic coding workspace. Run coding agents side by side, connect ACP-compatible tools, and review agent changes before they land in your project.',
  pycharm:
    'PyCharm is the JetBrains IDE for Python. It covers scientific stacks, web frameworks, debugging, and testing so Python projects stay organized and fast to navigate.',
  webstorm:
    'WebStorm is the JetBrains IDE for JavaScript and TypeScript. It supports modern front-end tooling, frameworks, and refactorings for web and Node.js work.',
  rider:
    'Rider is the JetBrains IDE for .NET. It combines a fast editor with rich ReSharper analysis for C#, Unity, ASP.NET, and cross-platform .NET development.',
  datagrip:
    'DataGrip is the JetBrains database IDE. Query, explore, and manage schemas across many database engines from one place with smart SQL assistance.',
  goland:
    'GoLand is the JetBrains IDE for Go. It understands modules, concurrency, and testing so Go services and tools are easier to write and debug.',
  rustrover:
    'RustRover is the JetBrains IDE for Rust. It helps with Cargo projects, ownership-aware insight, and debugging while you build safe systems software.',
  phpstorm:
    'PhpStorm is the JetBrains IDE for PHP. It supports modern PHP, frameworks, and front-end assets so web backends stay easy to maintain.',
  rubymine:
    'RubyMine is the JetBrains IDE for Ruby and Rails. It offers project-aware navigation, debugging, and tooling for Ruby web apps.',
  teamcity:
    'TeamCity is JetBrains’ CI/CD server. Automate builds and tests, get clear pipelines, and ship with confidence from your team’s continuous integration setup.',
  youtrack:
    'YouTrack is JetBrains’ issue tracker and project tool. Plan sprints, track bugs and features, and keep delivery work visible for the whole team.',
  qodana:
    'Qodana is JetBrains’ code quality platform. It runs static analysis in CI and surfaces issues early so quality gates protect every merge.',
  resharper:
    'ReSharper extends Visual Studio with JetBrains .NET analysis. Refactor safely, clean up code, and catch issues before they reach production.',
  dotmemory:
    'dotMemory is JetBrains’ .NET memory profiler. Find leaks, inspect heaps, and understand allocations when your app uses too much RAM.',
  dottrace:
    'dotTrace is JetBrains’ .NET performance profiler. Spot hot paths, slow methods, and bottlenecks so you can speed up critical code.',
  dotcover:
    'dotCover is JetBrains’ .NET coverage tool. See which code your tests exercise and close gaps that leave bugs uncaught.',
  toolbox:
    'Toolbox App manages your JetBrains tools in one place. Install, update, and switch IDE versions without hunting installers.',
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

export interface ProductAboutInfo {
  productLabel: string;
  toolPurpose: string;
  about: string;
  icon: string;
  accent: number;
  powerTitle: string;
}

/** Booth education panel after a unique power is chosen. */
export function productAboutForUpgrade(id: string): ProductAboutInfo | undefined {
  const def = getUpgradeDef(id);
  if (!def) {
    return undefined;
  }
  return {
    productLabel: PRODUCT_LABELS[def.product] ?? def.product,
    toolPurpose: PRODUCT_PURPOSE[def.product] ?? '',
    about: PRODUCT_ABOUT[def.product] ?? '',
    icon: ASSETS.upgrades[def.icon],
    accent: def.accent,
    powerTitle: def.title,
  };
}
