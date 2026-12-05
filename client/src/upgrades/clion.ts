/**
 * clion — fire rate / move speed come from derivePowers; overdrive flag here.
 */
import type { RunState } from '../systems/runState';

export function clionOverdriveEnabled(run: RunState): boolean {
  return run.powers.overdrive;
}
