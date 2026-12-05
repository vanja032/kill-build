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
    for (let i = 0; i < SPAWN.seedBugs; i += 1) {
      this.spawnBug();
    }
    for (let i = 0; i < SPAWN.seedTechDebt; i += 1) {
      this.spawnTechDebt();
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

  chaseAll(targetX: number, targetY: number): void {
    for (const entry of this.live) {
      entry.entity.chase(targetX, targetY);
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

  private randomEdgePoint(): { x: number; y: number } {
    const b = this.scene.physics.world.bounds;
    const left = b.x + EDGE;
    const top = b.y + EDGE;
    const right = b.right - EDGE;
    const bottom = b.bottom - EDGE;
    const w = Math.max(1, right - left);
    const h = Math.max(1, bottom - top);
    const edge = Math.floor(Math.random() * 4);
    switch (edge) {
      case 0:
        return { x: left + Math.random() * w, y: top };
      case 1:
        return { x: left + Math.random() * w, y: bottom };
      case 2:
        return { x: left, y: top + Math.random() * h };
      default:
        return { x: right, y: top + Math.random() * h };
    }
  }
}
