/**
 * 60 FPS visual simulation driven by authoritative snapshots.
 *
 * Enemies/remotes: lerp between consecutive auth poses (never extrapolate past
 * the latest auth). Extrapolate-then-re-pin was the mid-move rewind: display
 * ran ahead of auth, next snapshot slammed xy back → "previous position" +
 * bullets (server-auth) looked like misses.
 *
 * Projectiles: ballistic after spawn; local muzzle may nudge origin only.
 */
import { hypot, type WorldSnapshot } from '@kill-build/shared';
import type { InterpEnemy, InterpPlayer, InterpProjectile } from './InterpolationSystem';

/** Matches server MatchSimulation muzzle (PLAYER_RADIUS * 2). */
const MUZZLE_OFFSET = 36;

export interface MuzzlePose {
  x: number;
  y: number;
  aimX: number;
  aimY: number;
}

export interface VisKill {
  x: number;
  y: number;
  type: number;
}

interface VisEnemy {
  id: number;
  type: number;
  x: number;
  y: number;
  targetVx: number;
  targetVy: number;
  /** Auth pose at the start of the current segment. */
  fromX: number;
  fromY: number;
  /** Latest auth pose (segment end). */
  authX: number;
  authY: number;
  sinceSnap: number;
  /** Seconds to traverse from→auth (clamped measured interval). */
  spanSec: number;
  hp: number;
  maxHp: number;
  radius: number;
  missing: number;
  hurtMs: number;
}

interface VisProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  missing: number;
  lifeLeft: number;
  holdAgainstDespawn?: boolean;
}

interface VisRemote {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromX: number;
  fromY: number;
  authX: number;
  authY: number;
  sinceSnap: number;
  spanSec: number;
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
  missing: number;
}

const ENEMY_VEL_BLEND = 0.5;
const MAX_MISSING = 2;
const ENEMY_MAX_MISSING = 6;
const DEFAULT_SPAN_SEC = 1 / 30;
const MIN_SPAN_SEC = 1 / 60;
const MAX_SPAN_SEC = 0.12;
const DEFAULT_SNAP_DT = 1 / 30;
const KILL_FINISH_RADIUS = 140;

function muzzleWorld(pose: MuzzlePose): { x: number; y: number; aimX: number; aimY: number } {
  const len = hypot(pose.aimX, pose.aimY) || 1;
  const aimX = pose.aimX / len;
  const aimY = pose.aimY / len;
  return {
    x: pose.x + aimX * MUZZLE_OFFSET,
    y: pose.y + aimY * MUZZLE_OFFSET,
    aimX,
    aimY,
  };
}

function clampSpan(sec: number): number {
  return Math.max(MIN_SPAN_SEC, Math.min(MAX_SPAN_SEC, sec));
}

function segmentPose(
  fromX: number,
  fromY: number,
  authX: number,
  authY: number,
  sinceSnap: number,
  spanSec: number,
): { x: number; y: number } {
  const t = Math.min(1, sinceSnap / Math.max(MIN_SPAN_SEC, spanSec));
  return {
    x: fromX + (authX - fromX) * t,
    y: fromY + (authY - fromY) * t,
  };
}

export class WorldVisualSim {
  private enemies = new Map<number, VisEnemy>();
  private projectiles = new Map<number, VisProjectile>();
  private remotes = new Map<number, VisRemote>();
  private lastTick = -1;
  private readonly enemyOutBuf: InterpEnemy[] = [];
  private readonly projectileOutBuf: InterpProjectile[] = [];
  private readonly remoteOutBuf: InterpPlayer[] = [];
  private pendingKills: VisKill[] = [];
  private dyingFlash: InterpEnemy[] = [];
  localPlayerId: number | null = null;
  localMuzzle: MuzzlePose | null = null;

  reset(): void {
    this.enemies.clear();
    this.projectiles.clear();
    this.remotes.clear();
    this.enemyOutBuf.length = 0;
    this.projectileOutBuf.length = 0;
    this.remoteOutBuf.length = 0;
    this.pendingKills = [];
    this.dyingFlash = [];
    this.lastTick = -1;
    this.localMuzzle = null;
  }

  drainKills(): VisKill[] {
    if (this.pendingKills.length === 0) {
      return [];
    }
    const out = this.pendingKills;
    this.pendingKills = [];
    return out;
  }

  applySnapshot(snap: WorldSnapshot): void {
    if (snap.tick <= this.lastTick) {
      return;
    }
    this.lastTick = snap.tick;

    const seenR = new Set<number>();
    for (const p of snap.players) {
      if (this.localPlayerId !== null && p.id === this.localPlayerId) {
        continue;
      }
      seenR.add(p.id);
      const cur = this.remotes.get(p.id);
      if (!cur) {
        this.remotes.set(p.id, {
          id: p.id,
          x: p.x,
          y: p.y,
          vx: p.vx,
          vy: p.vy,
          fromX: p.x,
          fromY: p.y,
          authX: p.x,
          authY: p.y,
          sinceSnap: 0,
          spanSec: DEFAULT_SPAN_SEC,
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
          missing: 0,
        });
        continue;
      }
      cur.aimX = p.aimX;
      cur.aimY = p.aimY;
      cur.hp = p.hp;
      cur.flags = p.flags;
      cur.kills = p.kills;
      cur.junieX = p.junieX;
      cur.junieY = p.junieY;
      cur.agents = p.agents;
      cur.auraRadius = p.auraRadius;
      cur.qodanaRadius = p.qodanaRadius;
      cur.missing = 0;
      cur.vx += (p.vx - cur.vx) * ENEMY_VEL_BLEND;
      cur.vy += (p.vy - cur.vy) * ENEMY_VEL_BLEND;
      // Segment from previous auth → new auth (not from extrapolated display).
      cur.spanSec = clampSpan(cur.sinceSnap || DEFAULT_SPAN_SEC);
      cur.fromX = cur.authX;
      cur.fromY = cur.authY;
      cur.authX = p.x;
      cur.authY = p.y;
      cur.sinceSnap = 0;
      const pose = segmentPose(cur.fromX, cur.fromY, cur.authX, cur.authY, 0, cur.spanSec);
      cur.x = pose.x;
      cur.y = pose.y;
    }
    for (const [id, r] of this.remotes) {
      if (!seenR.has(id)) {
        r.missing += 1;
        if (r.missing > MAX_MISSING) {
          this.remotes.delete(id);
        }
      }
    }

    if (snap.enemies) {
      const seenE = new Set<number>();
      for (const e of snap.enemies) {
        seenE.add(e.id);
        this.applyEnemySample(
          e.id,
          e.type,
          e.x,
          e.y,
          e.hp,
          e.maxHp,
          e.radius,
          e.vx,
          e.vy,
        );
      }
      for (const [id, e] of this.enemies) {
        if (!seenE.has(id)) {
          e.missing += 1;
          if (e.missing > ENEMY_MAX_MISSING) {
            this.enemies.delete(id);
          }
        }
      }
    } else {
      for (const id of snap.enemyDespawnIds ?? []) {
        this.despawnEnemy(id, true);
      }
      for (const e of snap.enemySpawns ?? []) {
        this.applyEnemySample(
          e.id,
          e.type,
          e.x,
          e.y,
          e.hp,
          e.maxHp,
          e.radius,
          e.vx,
          e.vy,
        );
      }
      for (const e of snap.enemyUpdates ?? []) {
        const cur = this.enemies.get(e.id);
        // Missed spawn/keyframe must not leave a server-live ghost: create from pose.
        const type = cur?.type ?? 0;
        this.applyEnemySample(
          e.id,
          type,
          e.x,
          e.y,
          e.hp,
          e.maxHp,
          e.radius,
          e.vx,
          e.vy,
        );
      }
    }

    if (snap.projectiles) {
      const seenP = new Set<number>();
      for (const p of snap.projectiles) {
        seenP.add(p.id);
        const cur = this.projectiles.get(p.id);
        if (!cur) {
          this.projectiles.set(p.id, this.spawnVisualProjectile(p));
        } else {
          cur.missing = 0;
        }
      }
      for (const [id, p] of this.projectiles) {
        if (p.holdAgainstDespawn) {
          continue;
        }
        if (!seenP.has(id)) {
          this.projectiles.delete(id);
        }
      }
    } else {
      for (const id of snap.projectileDespawnIds ?? []) {
        const cur = this.projectiles.get(id);
        if (cur?.holdAgainstDespawn) {
          continue;
        }
        this.projectiles.delete(id);
      }
      for (const p of snap.projectileSpawns ?? []) {
        if (!this.projectiles.has(p.id)) {
          this.projectiles.set(p.id, this.spawnVisualProjectile(p));
        }
      }
    }
  }

  private applyEnemySample(
    id: number,
    type: number,
    x: number,
    y: number,
    hp: number,
    maxHp?: number,
    radius?: number,
    vx?: number,
    vy?: number,
  ): void {
    const cur = this.enemies.get(id);
    if (!cur) {
      const tvx = vx ?? 0;
      const tvy = vy ?? 0;
      this.enemies.set(id, {
        id,
        type,
        x,
        y,
        targetVx: tvx,
        targetVy: tvy,
        fromX: x,
        fromY: y,
        authX: x,
        authY: y,
        sinceSnap: 0,
        spanSec: DEFAULT_SPAN_SEC,
        hp,
        maxHp: maxHp ?? Math.max(hp, 1),
        radius: radius ?? 12,
        missing: 0,
        hurtMs: 0,
      });
      return;
    }
    cur.type = type;
    if (hp < cur.hp) {
      cur.hurtMs = 0.22;
    }
    cur.hp = hp;
    if (typeof maxHp === 'number') {
      cur.maxHp = maxHp;
    }
    if (typeof radius === 'number') {
      cur.radius = radius;
    }
    cur.missing = 0;
    let nextVx: number;
    let nextVy: number;
    if (typeof vx === 'number' && typeof vy === 'number') {
      nextVx = vx;
      nextVy = vy;
    } else {
      const dtEst = Math.max(DEFAULT_SNAP_DT * 0.5, Math.min(0.1, cur.sinceSnap || DEFAULT_SNAP_DT));
      nextVx = (x - cur.authX) / dtEst;
      nextVy = (y - cur.authY) / dtEst;
    }
    cur.targetVx += (nextVx - cur.targetVx) * ENEMY_VEL_BLEND;
    cur.targetVy += (nextVy - cur.targetVy) * ENEMY_VEL_BLEND;

    cur.spanSec = clampSpan(cur.sinceSnap || DEFAULT_SPAN_SEC);
    cur.fromX = cur.authX;
    cur.fromY = cur.authY;
    cur.authX = x;
    cur.authY = y;
    cur.sinceSnap = 0;
    const pose = segmentPose(cur.fromX, cur.fromY, cur.authX, cur.authY, 0, cur.spanSec);
    cur.x = pose.x;
    cur.y = pose.y;
  }

  private despawnEnemy(id: number, withKillFx: boolean): void {
    const e = this.enemies.get(id);
    if (!e) {
      return;
    }
    if (withKillFx) {
      const x = e.x;
      const y = e.y;
      this.pendingKills.push({ x, y, type: e.type });
      this.dyingFlash.push({
        id: e.id,
        type: e.type,
        x,
        y,
        hp: 0,
        maxHp: e.maxHp,
        radius: e.radius,
      });
      this.finishProjectileAt(x, y);
    }
    this.enemies.delete(id);
  }

  private finishProjectileAt(x: number, y: number): void {
    let best: VisProjectile | null = null;
    let bestD = KILL_FINISH_RADIUS;
    for (const p of this.projectiles.values()) {
      if (p.holdAgainstDespawn) {
        continue;
      }
      const d = hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (!best) {
      const sparkId = -1 - this.pendingKills.length;
      this.projectiles.set(sparkId, {
        id: sparkId,
        x,
        y,
        vx: 0,
        vy: 0,
        missing: 0,
        lifeLeft: 0.07,
        holdAgainstDespawn: true,
      });
      return;
    }
    best.x = x;
    best.y = y;
    best.vx = 0;
    best.vy = 0;
    best.lifeLeft = 0.07;
    best.holdAgainstDespawn = true;
  }

  private spawnVisualProjectile(p: {
    id: number;
    ownerId: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
  }): VisProjectile {
    let x = p.x;
    let y = p.y;
    if (
      this.localPlayerId !== null &&
      p.ownerId === this.localPlayerId &&
      this.localMuzzle
    ) {
      const m = muzzleWorld(this.localMuzzle);
      x = m.x;
      y = m.y;
    }
    return {
      id: p.id,
      x,
      y,
      vx: p.vx,
      vy: p.vy,
      missing: 0,
      lifeLeft: 2.4,
    };
  }

  step(dtMs: number): void {
    const dt = Math.max(0, dtMs) / 1000;
    for (const e of this.enemies.values()) {
      e.sinceSnap += dt;
      if (e.hurtMs > 0) {
        e.hurtMs = Math.max(0, e.hurtMs - dt);
      }
      const pose = segmentPose(e.fromX, e.fromY, e.authX, e.authY, e.sinceSnap, e.spanSec);
      e.x = pose.x;
      e.y = pose.y;
    }
    for (const [id, p] of this.projectiles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.lifeLeft -= dt;
      if (p.lifeLeft <= 0) {
        this.projectiles.delete(id);
      }
    }
    for (const r of this.remotes.values()) {
      if ((r.flags & 2) !== 0) {
        continue;
      }
      r.sinceSnap += dt;
      const pose = segmentPose(r.fromX, r.fromY, r.authX, r.authY, r.sinceSnap, r.spanSec);
      r.x = pose.x;
      r.y = pose.y;
    }
  }

  enemiesOut(): InterpEnemy[] {
    const out = this.enemyOutBuf;
    let i = 0;
    for (const e of this.enemies.values()) {
      let row = out[i];
      if (!row) {
        row = { id: 0, type: 0, x: 0, y: 0, hp: 0, maxHp: 1, radius: 12 };
        out[i] = row;
      }
      row.id = e.id;
      row.type = e.type;
      row.x = e.x;
      row.y = e.y;
      row.hp = e.hp;
      row.maxHp = e.maxHp;
      row.radius = e.radius;
      row.hurt = e.hurtMs > 0;
      i += 1;
    }
    for (const d of this.dyingFlash) {
      let row = out[i];
      if (!row) {
        row = { id: 0, type: 0, x: 0, y: 0, hp: 0, maxHp: 1, radius: 12 };
        out[i] = row;
      }
      row.id = d.id;
      row.type = d.type;
      row.x = d.x;
      row.y = d.y;
      row.hp = 0;
      row.maxHp = d.maxHp;
      row.radius = d.radius;
      row.hurt = true;
      i += 1;
    }
    this.dyingFlash.length = 0;
    out.length = i;
    return out;
  }

  projectilesOut(): InterpProjectile[] {
    const out = this.projectileOutBuf;
    let i = 0;
    for (const p of this.projectiles.values()) {
      let row = out[i];
      if (!row) {
        row = { id: 0, x: 0, y: 0, vx: 0, vy: 0 };
        out[i] = row;
      }
      row.id = p.id;
      row.x = p.x;
      row.y = p.y;
      row.vx = p.vx;
      row.vy = p.vy;
      i += 1;
    }
    out.length = i;
    return out;
  }

  remotesOut(): InterpPlayer[] {
    const out = this.remoteOutBuf;
    let i = 0;
    for (const r of this.remotes.values()) {
      let row = out[i];
      if (!row) {
        row = { id: 0, x: 0, y: 0, aimX: 1, aimY: 0, hp: 0, flags: 0, kills: 0 };
        out[i] = row;
      }
      row.id = r.id;
      row.x = r.x;
      row.y = r.y;
      row.aimX = r.aimX;
      row.aimY = r.aimY;
      row.hp = r.hp;
      row.flags = r.flags;
      row.kills = r.kills;
      row.junieX = r.junieX;
      row.junieY = r.junieY;
      row.agents = r.agents;
      row.auraRadius = r.auraRadius;
      row.qodanaRadius = r.qodanaRadius;
      i += 1;
    }
    out.length = i;
    return out;
  }
}
