/**
 * idea — IntelliJ IDEA: bullets pierce / chain (pierceLeft = stack).
 */
import { UPGRADES } from '../config/constants';
import type { RunState } from '../systems/runState';

/** Pierce remaining after first hit (= extra enemies the bullet can pass through). */
export function pierceLeftFromIdea(run: RunState): number {
  const stack = run.upgrades.idea;
  if (stack <= 0) {
    return 0;
  }
  return stack * UPGRADES.ideaPiercePerStack;
}
