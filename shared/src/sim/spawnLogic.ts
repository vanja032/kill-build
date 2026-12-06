/**
 * Spawn interval + weighted type pick + edge points (pure).
 */
import { ENEMY_DEFS, type EnemyTypeId } from './enemyDefs.js';

export const SPAWN_TUNING = {
  baseIntervalMs: 1150,
  minIntervalMs: 450,
  intervalPerLevelMs: 55,
  intervalPerMinuteMs: 70,
  /** Hard ceiling for simultaneous live enemies (gameplay). */
  maxLive: 40,
  seedBugs: 4,
  seedTechDebt: 2,
  edgeInset: 52,
  minSeparation: 110,
} as const;

export function spawnIntervalMs(level: number, elapsedMs: number): number {
  const minutes = elapsedMs / 60000;
  const raw =
    SPAWN_TUNING.baseIntervalMs -
    (Math.max(1, level) - 1) * SPAWN_TUNING.intervalPerLevelMs -
    minutes * SPAWN_TUNING.intervalPerMinuteMs;
  return Math.max(SPAWN_TUNING.minIntervalMs, raw);
}

export function pickEnemyType(level: number, random: () => number): EnemyTypeId {
  const pool = ENEMY_DEFS.filter((d) => level >= d.minLevel);
  const total = pool.reduce((s, d) => s + d.weight, 0);
  let roll = random() * total;
  for (const d of pool) {
    roll -= d.weight;
    if (roll <= 0) {
      return d.type;
    }
  }
  return 'bug';
}

export function randomEdgePoint(
  worldW: number,
  worldH: number,
  random: () => number,
): { x: number; y: number } {
  const inset = SPAWN_TUNING.edgeInset;
  const side = Math.floor(random() * 4);
  switch (side) {
    case 0:
      return { x: inset + random() * (worldW - inset * 2), y: inset };
    case 1:
      return { x: inset + random() * (worldW - inset * 2), y: worldH - inset };
    case 2:
      return { x: inset, y: inset + random() * (worldH - inset * 2) };
    default:
      return { x: worldW - inset, y: inset + random() * (worldH - inset * 2) };
  }
}

export function perimeterSlot(
  worldW: number,
  worldH: number,
  phase: number,
  slot: number,
  total: number,
): { x: number; y: number } {
  const inset = SPAWN_TUNING.edgeInset;
  const t = phase + (slot / Math.max(1, total)) * Math.PI * 2;
  const cx = worldW / 2;
  const cy = worldH / 2;
  const rx = worldW / 2 - inset;
  const ry = worldH / 2 - inset;
  // Map angle onto rectangle perimeter approximately via ellipse then clamp.
  let x = cx + Math.cos(t) * rx;
  let y = cy + Math.sin(t) * ry;
  x = Math.max(inset, Math.min(worldW - inset, x));
  y = Math.max(inset, Math.min(worldH - inset, y));
  // Push to nearest edge for true perimeter feel.
  const dl = x - inset;
  const dr = worldW - inset - x;
  const dt = y - inset;
  const db = worldH - inset - y;
  const m = Math.min(dl, dr, dt, db);
  if (m === dl) {
    x = inset;
  } else if (m === dr) {
    x = worldW - inset;
  } else if (m === dt) {
    y = inset;
  } else {
    y = worldH - inset;
  }
  return { x, y };
}
