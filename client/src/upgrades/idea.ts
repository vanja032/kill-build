/**
 * idea — pierce / chain helpers from derived powers.
 */
import type { RunState } from '../systems/runState';

export function pierceLeftFromIdea(run: RunState): number {
  return run.powers.pierce;
}

export function ideaChainEnabled(run: RunState): boolean {
  return run.powers.chain;
}

export function ideaSmartTarget(run: RunState): boolean {
  return run.powers.smartTarget;
}
