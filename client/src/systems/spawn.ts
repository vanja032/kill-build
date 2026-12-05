/**
 * SpawnSystem — edge spawning on the large world arena (camera-follow).
 */
import Phaser from 'phaser';
import { GAME } from '../config/constants';
import { Bug } from '../entities/Bug';
import { TechDebt } from '../entities/TechDebt';

const EDGE = GAME.arenaInset + 48;

/** Draft cadence — unlock via playtest; not final balance. */
const DRAFT_SPAWN = {
  intervalMs: 1600,
  techDebtChance: 0.22,
} as const;

export type LiveEnemy =
  | { kind: 'bug'; entity: Bug }
  | { kind: 'techDebt'; entity: TechDebt };

export class SpawnSystem {
  private readonly scene: Phaser.Scene;
  private readonly live: LiveEnemy[] = [];
  private accumulatorMs = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  update(deltaMs: number): void {
    this.accumulatorMs += deltaMs;
    while (this.accumulatorMs >= DRAFT_SPAWN.intervalMs) {
      this.accumulatorMs -= DRAFT_SPAWN.intervalMs;
      if (Math.random() < DRAFT_SPAWN.techDebtChance) {
        this.spawnTechDebt();
      } else {
        this.spawnBug();
      }
    }
    this.pruneDead();
  }

  spawnBug(): Bug {
    const { x, y } = this.randomEdgePoint();
    const entity = new Bug(this.scene, x, y);
    this.live.push({ kind: 'bug', entity });
    return entity;
  }

  spawnTechDebt(): TechDebt {
    const { x, y } = this.randomEdgePoint();
    const entity = new TechDebt(this.scene, x, y);
    this.live.push({ kind: 'techDebt', entity });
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

  removeEntity(entity: Bug | TechDebt): void {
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

  /** Spawn on the perimeter of the physics world (large arena). */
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
