/**
 * catalog — product card copy for UpgradeScene (booth education).
 * Junie blurbs depend on stack: first pick = companion, later = arm/DPS.
 */
import type { UpgradeId } from '@kill-build/shared';
import type { RunState } from '../systems/runState';

export interface UpgradeCardInfo {
  id: UpgradeId;
  title: string;
  blurb: string;
  accent: number;
}

const IDEA: UpgradeCardInfo = {
  id: 'idea',
  title: 'IntelliJ IDEA',
  blurb: 'Smart Java & Kotlin IDE\nBullets pierce extra enemies',
  accent: 0xff9f1c,
};

const CLION: UpgradeCardInfo = {
  id: 'clion',
  title: 'CLion',
  blurb: 'C/C++ IDE built for performance\n+ Fire rate & move speed',
  accent: 0x00f0ff,
};

function junieCard(stack: number): UpgradeCardInfo {
  if (stack <= 0) {
    return {
      id: 'junie',
      title: 'Junie',
      blurb: 'JetBrains AI coding agent\nOrbiting companion (no guns yet)',
      accent: 0xff2bd6,
    };
  }
  if (stack === 1) {
    return {
      id: 'junie',
      title: 'Junie Armed',
      blurb: 'Arm your Junie companion\nDrone starts auto-shooting',
      accent: 0xff2bd6,
    };
  }
  return {
    id: 'junie',
    title: 'Junie',
    blurb: 'Upgrade drone firepower\nFaster companion shots',
    accent: 0xff2bd6,
  };
}

/** Three cards for this run — Junie copy / title changes with stack. */
export function upgradeCardsForRun(run: RunState): UpgradeCardInfo[] {
  return [IDEA, CLION, junieCard(run.upgrades.junie)];
}

/** @deprecated Prefer {@link upgradeCardsForRun} — static snapshot for docs/tests. */
export const UPGRADE_CARDS: readonly UpgradeCardInfo[] = [
  IDEA,
  CLION,
  junieCard(0),
] as const;
