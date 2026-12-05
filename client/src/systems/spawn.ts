/**
 * SpawnSystem — edge spawning scaled by player level + elapsed time.
 */
import type { EnemyType } from '@kill-build/shared';
import Phaser from 'phaser';
import { GAME, SPAWN } from '../config/constants';
import { Bug } from '../entities/Bug';
import { ClientRequest } from '../entities/ClientRequest';
import { CriticalBug } from '../entities/CriticalBug';
import type { Enemy } from '../entities/Enemy';
import { MemoryLeak } from '../entities/MemoryLeak';
import { ProductionError } from '../entities/ProductionError';
import { ScopeCreep } from '../entities/ScopeCreep';
import { TechDebt } from '../entities/TechDebt';

const EDGE = GAME.arenaInset + 48;
/** Prefer spawn points at least this far from other live enemies (avoids stacked HP bars). */
const MIN_SPAWN_SEPARATION = 110;
const SPAWN_CANDIDATE_TRIES = 14;

export type LiveEnemy = { kind: EnemyType; entity: Enemy };

type Weight = { type: EnemyType; w: number; minLevel: number };

const WEIGHTS: Weight[] = [
  { type: 'bug', w: 8, minLevel: 1 },
  { type: 'techDebt', w: 4, minLevel: 1 },
  { type: 'criticalBug', w: 5, minLevel: 2 },
  { type: 'memoryLeak', w: 4, minLevel: 3 },
  { type: 'productionError', w: 4, minLevel: 4 },
  { type: 'clientRequest', w: 4, minLevel: 5 },
  { type: 'scopeCreep', w: 3, minLevel: 6 },
];

export class SpawnSystem {
  private readonly scene: Phaser.Scene;
  private readonly live: LiveEnemy[] = [];
  private accumulatorMs = 0;
  private playerLevel = 1;
  private elapsedMs = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  setDifficulty(level: number, elapsedMs: number): void {
    this.playerLevel = Math.max(1, level);
    this.elapsedMs = Math.max(0, elapsedMs);
  }

  intervalMs(): number {
    const minutes = this.elapsedMs / 60000;
    const raw =
      SPAWN.baseIntervalMs -
      (this.playerLevel - 1) * SPAWN.intervalPerLevelMs -
      minutes * SPAWN.intervalPerMinuteMs;
    return Math.max(SPAWN.minIntervalMs, raw);
  }

  update(deltaMs: number): void {
    this.elapsedMs += deltaMs;
    this.accumulatorMs += deltaMs;
    const interval = this.intervalMs();
    while (this.accumulatorMs >= interval && this.live.length < SPAWN.maxLive) {
      this.accumulatorMs -= interval;
      this.spawnWeighted();
    }
    this.pruneDead();
  }

  seedOpeningWave(): void {
    const total = SPAWN.seedBugs + SPAWN.seedTechDebt;
    const phase = Math.random() * Math.PI * 2;
    let slot = 0;
    for (let i = 0; i < SPAWN.seedBugs; i += 1) {
      const { x, y } = this.perimeterSlot(phase, slot, total);
      slot += 1;
      this.spawnBugAt(x, y);
    }
    for (let i = 0; i < SPAWN.seedTechDebt; i += 1) {
      const { x, y } = this.perimeterSlot(phase, slot, total);
      slot += 1;
      const entity = new TechDebt(this.scene, x, y);
      this.live.push({ kind: 'techDebt', entity });
    }
  }

  spawnWeighted(): Enemy {
    const pool = WEIGHTS.filter((w) => this.playerLevel >= w.minLevel);
    const total = pool.reduce((s, w) => s + w.w, 0);
    let roll = Math.random() * total;
    let pick: EnemyType = 'bug';
    for (const w of pool) {
      roll -= w.w;
      if (roll <= 0) {
        pick = w.type;
        break;
      }
    }
    return this.spawnType(pick);
  }

  spawnType(type: EnemyType): Enemy {
    switch (type) {
      case 'techDebt':
        return this.spawnTechDebt();
      case 'criticalBug':
        return this.spawnAt((s, x, y) => new CriticalBug(s, x, y), 'criticalBug');
      case 'memoryLeak':
        return this.spawnAt((s, x, y) => new MemoryLeak(s, x, y), 'memoryLeak');
      case 'productionError':
        return this.spawnAt((s, x, y) => new ProductionError(s, x, y), 'productionError');
      case 'clientRequest':
        return this.spawnAt((s, x, y) => new ClientRequest(s, x, y), 'clientRequest');
      case 'scopeCreep':
        return this.spawnAt((s, x, y) => new ScopeCreep(s, x, y), 'scopeCreep');
      case 'bug':
      default:
        return this.spawnBug();
    }
  }

  spawnBug(): Bug {
    return this.spawnAt((s, x, y) => new Bug(s, x, y), 'bug') as Bug;
  }

  spawnTechDebt(): TechDebt {
    return this.spawnAt((s, x, y) => new TechDebt(s, x, y), 'techDebt') as TechDebt;
  }

  /** Spawn a Bug at an explicit point (Scope Creep split). */
  spawnBugAt(x: number, y: number): Bug {
    const entity = new Bug(this.scene, x, y);
    this.live.push({ kind: 'bug', entity });
    return entity;
  }

  private spawnAt(
    factory: (scene: Phaser.Scene, x: number, y: number) => Enemy,
    kind: EnemyType,
  ): Enemy {
    const { x, y } = this.randomEdgePoint();
    const entity = factory(this.scene, x, y);
    this.live.push({ kind, entity });
    return entity;
  }

  getLiveEnemies(): readonly LiveEnemy[] {
    return this.live;
  }

  getCombatTargets(): { x: number; y: number }[] {
    return this.live.map((e) => ({ x: e.entity.x, y: e.entity.y }));
  }

  /**
   * Steer live enemies toward the player.
   * `skipUntil` pauses chase while an enemy is in a bump-rebound window
   * so they bounce off the player edge instead of tunneling through.
   */
  chaseAll(
    targetX: number,
    targetY: number,
    opts?: { nowMs?: number; skipUntil?: WeakMap<object, number> },
  ): void {
    const now = opts?.nowMs ?? 0;
    const skip = opts?.skipUntil;
    for (const entry of this.live) {
      if (skip && (skip.get(entry.entity) ?? 0) > now) {
        // Ice coast after a bump — keep drag, do not re-steer into the player.
        continue;
      }
      const physicsBody = entry.entity.body.body as Phaser.Physics.Arcade.Body | null;
      if (physicsBody) {
        physicsBody.setDrag(0, 0);
      }
      entry.entity.chase(targetX, targetY);
    }
  }

  /** Call after physics step so bars sit on the true body position (no approach jitter). */
  syncAllHealthBars(): void {
    for (const entry of this.live) {
      entry.entity.syncHealthBar();
    }
  }

  tickAll(deltaMs: number, playerX: number, playerY: number): void {
    for (const entry of this.live) {
      entry.entity.tick?.(deltaMs, playerX, playerY);
    }
  }

  removeEntity(entity: Enemy): void {
    const idx = this.live.findIndex((e) => e.entity === entity);
    if (idx >= 0) {
      this.live.splice(idx, 1);
    }
  }

  pruneDead(): void {
    for (let i = this.live.length - 1; i >= 0; i -= 1) {
      const body = this.live[i].entity.body;
      if (!body.active) {
        this.live.splice(i, 1);
      }
    }
  }

  destroy(): void {
    for (const entry of this.live) {
      entry.entity.destroy();
    }
    this.live.length = 0;
  }

  /**
   * Even perimeter slots for the opening wave (plus a little jitter)
   * so seed enemies approach from different sides.
   */
  private perimeterSlot(phase: number, slot: number, total: number): { x: number; y: number } {
    const n = Math.max(1, total);
    const jitter = (Math.random() - 0.5) * ((Math.PI * 2) / n) * 0.35;
    const angle = phase + (slot / n) * Math.PI * 2 + jitter;
    return this.pointOnPerimeter(angle);
  }

  /** Map an angle to a point on the arena edge rectangle. */
  private pointOnPerimeter(angle: number): { x: number; y: number } {
    const b = this.scene.physics.world.bounds;
    const left = b.x + EDGE;
    const top = b.y + EDGE;
    const right = b.right - EDGE;
    const bottom = b.bottom - EDGE;
    const cx = (left + right) / 2;
    const cy = (top + bottom) / 2;
    const hw = Math.max(1, (right - left) / 2);
    const hh = Math.max(1, (bottom - top) / 2);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const scale = 1 / Math.max(Math.abs(dx) / hw, Math.abs(dy) / hh);
    // Small along-edge / inward jitter so stacked angles still separate a bit.
    const jx = (Math.random() - 0.5) * 36;
    const jy = (Math.random() - 0.5) * 36;
    return {
      x: Phaser.Math.Clamp(cx + dx * scale + jx, left, right),
      y: Phaser.Math.Clamp(cy + dy * scale + jy, top, bottom),
    };
  }

  private sampleEdgePoint(): { x: number; y: number } {
    return this.pointOnPerimeter(Math.random() * Math.PI * 2);
  }

  /** Min squared distance to any live enemy (Infinity if none). */
  private minDistSqToLive(x: number, y: number): number {
    let best = Number.POSITIVE_INFINITY;
    for (const entry of this.live) {
      const dx = entry.entity.x - x;
      const dy = entry.entity.y - y;
      best = Math.min(best, dx * dx + dy * dy);
    }
    return best;
  }

  /**
   * Pick an edge point away from existing enemies so HP bars do not stack
   * and approaches come from different directions.
   */
  private randomEdgePoint(): { x: number; y: number } {
    if (this.live.length === 0) {
      return this.sampleEdgePoint();
    }
    const want = MIN_SPAWN_SEPARATION * MIN_SPAWN_SEPARATION;
    let best = this.sampleEdgePoint();
    let bestScore = this.minDistSqToLive(best.x, best.y);
    for (let i = 1; i < SPAWN_CANDIDATE_TRIES; i += 1) {
      const candidate = this.sampleEdgePoint();
      const score = this.minDistSqToLive(candidate.x, candidate.y);
      if (score > bestScore) {
        best = candidate;
        bestScore = score;
      }
      if (bestScore >= want) {
        break;
      }
    }
    return best;
  }
}
