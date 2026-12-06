/**
 * Lightweight interpolation from SnapshotBuffer — called every render frame.
 * Remote entities: delayed lerp. Local player: newest snapshot (responsive).
 */
import {
  lerp,
  type SnapshotEnemy,
  type SnapshotPlayer,
  type SnapshotProjectile,
  type WorldSnapshot,
} from '@kill-build/shared';
import type { SnapshotBuffer } from './SnapshotBuffer';

export interface InterpPlayer {
  id: number;
  x: number;
  y: number;
  aimX: number;
  aimY: number;
  hp: number;
  flags: number;
  kills: number;
  junieX?: number;
  junieY?: number;
  agents?: Array<{ x: number; y: number }>;
  auraRadius?: number;
  qodanaRadius?: number;
  shield?: number;
}

export interface InterpEnemy {
  id: number;
  type: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  /** True briefly after an auth HP drop — bar/flash priority. */
  hurt?: boolean;
}

export interface InterpProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface InterpFrame {
  players: InterpPlayer[];
  enemies: InterpEnemy[];
  projectiles: InterpProjectile[];
  underrun: boolean;
  renderServerTimeMs: number;
  roomState: WorldSnapshot['roomState'] | null;
  deadlineFill: number;
  timeLeft: number;
}

function indexById<T extends { id: number }>(list: T[]): Map<number, T> {
  const map = new Map<number, T>();
  for (const item of list) {
    map.set(item.id, item);
  }
  return map;
}

function lerpPlayer(a: SnapshotPlayer, b: SnapshotPlayer, t: number, spanSec: number): InterpPlayer {
  const span = Math.max(1 / 60, spanSec);
  const out: InterpPlayer = {
    id: b.id,
    x: hermite(a.x, a.vx, b.x, b.vx, t, span),
    y: hermite(a.y, a.vy, b.y, b.vy, t, span),
    aimX: lerp(a.aimX, b.aimX, t),
    aimY: lerp(a.aimY, b.aimY, t),
    hp: b.hp,
    flags: b.flags,
    kills: b.kills,
  };
  if (typeof b.junieX === 'number' && typeof b.junieY === 'number') {
    out.junieX =
      typeof a.junieX === 'number' ? lerp(a.junieX, b.junieX, t) : b.junieX;
    out.junieY =
      typeof a.junieY === 'number' ? lerp(a.junieY, b.junieY, t) : b.junieY;
  }
  if (b.agents) {
    out.agents = b.agents;
  }
  if (typeof b.auraRadius === 'number') {
    out.auraRadius = b.auraRadius;
  }
  if (typeof b.qodanaRadius === 'number') {
    out.qodanaRadius = b.qodanaRadius;
  }
  if (typeof b.shield === 'number') {
    out.shield = b.shield;
  }
  return out;
}

function snapPlayer(p: SnapshotPlayer): InterpPlayer {
  return {
    id: p.id,
    x: p.x,
    y: p.y,
    aimX: p.aimX,
    aimY: p.aimY,
    hp: p.hp,
    flags: p.flags,
    kills: p.kills,
    junieX: p.junieX,
    junieY: p.junieY,
    agents: p.agents,
    auraRadius: p.auraRadius,
    qodanaRadius: p.qodanaRadius,
    shield: p.shield,
  };
}

/** Cubic hermite using snapshot velocities — smoother than linear at 30 Hz. */
function hermite(x0: number, v0: number, x1: number, v1: number, t: number, spanSec: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  return h00 * x0 + h10 * spanSec * v0 + h01 * x1 + h11 * spanSec * v1;
}

function lerpEnemy(a: SnapshotEnemy, b: SnapshotEnemy, t: number, spanSec: number): InterpEnemy {
  const span = Math.max(1 / 60, spanSec);
  return {
    id: b.id,
    type: b.type,
    x: hermite(a.x, a.vx ?? 0, b.x, b.vx ?? 0, t, span),
    y: hermite(a.y, a.vy ?? 0, b.y, b.vy ?? 0, t, span),
    hp: b.hp,
    maxHp: b.maxHp ?? a.maxHp ?? Math.max(b.hp, 1),
    radius: b.radius ?? a.radius ?? 12,
  };
}

function lerpProjectile(
  a: SnapshotProjectile,
  b: SnapshotProjectile,
  t: number,
): InterpProjectile {
  return {
    id: b.id,
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    vx: b.vx,
    vy: b.vy,
  };
}

export class InterpolationSystem {
  localPlayerId: number | null = null;

  constructor(private readonly buffer: SnapshotBuffer) {}

  sample(): InterpFrame {
    const pair = this.buffer.sampleForRender();
    const newest = this.buffer.newest;

    if (!pair || !newest) {
      return {
        players: [],
        enemies: [],
        projectiles: [],
        underrun: true,
        renderServerTimeMs: 0,
        roomState: null,
        deadlineFill: 0,
        timeLeft: 120,
      };
    }

    const { from, to, t, underrun, renderServerTimeMs } = pair;
    const spanSec = Math.max(0.001, (to.serverTimeMs - from.serverTimeMs) / 1000);
    const fromPlayers = indexById(from.players);
    const newestPlayers = indexById(newest.players);
    const players: InterpPlayer[] = [];
    for (const bp of to.players) {
      if (this.localPlayerId !== null && bp.id === this.localPlayerId) {
        const live = newestPlayers.get(bp.id) ?? bp;
        players.push(snapPlayer(live));
        continue;
      }
      const ap = fromPlayers.get(bp.id) ?? bp;
      players.push(lerpPlayer(ap, bp, t, spanSec));
    }

    const fromEnemies = indexById(from.enemies ?? []);
    const enemies: InterpEnemy[] = [];
    for (const be of to.enemies ?? []) {
      const ae = fromEnemies.get(be.id) ?? be;
      enemies.push(lerpEnemy(ae, be, t, spanSec));
    }

    const fromProj = indexById(from.projectiles ?? []);
    const projectiles: InterpProjectile[] = [];
    for (const bp of to.projectiles ?? []) {
      const ap = fromProj.get(bp.id) ?? bp;
      projectiles.push(lerpProjectile(ap, bp, t));
    }

    return {
      players,
      enemies,
      projectiles,
      underrun,
      renderServerTimeMs,
      roomState: to.roomState,
      deadlineFill: to.deadlineFill,
      timeLeft: to.timeLeft,
    };
  }
}
