/**
 * SpawnSystem — draft edge spawning for Bug and TechDebt (MVP-3).
 */
import Phaser from 'phaser';
import { GAME } from '../config/constants';
import { Bug } from '../entities/Bug';
import { TechDebt } from '../entities/TechDebt';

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
    const { x, y } = randomEdgePoint();
    const entity = new Bug(this.scene, x, y);
    this.live.push({ kind: 'bug', entity });
    return entity;
  }

  spawnTechDebt(): TechDebt {
    const { x, y } = randomEdgePoint();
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
    }
  }

  /** Drop a killed enemy from the live list (body already destroyed). */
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
}

function randomEdgePoint(): { x: number; y: number } {
  const edge = Math.floor(Math.random() * 4);
  switch (edge) {
    case 0:
      return { x: Math.random() * GAME.width, y: 40 };
    case 1:
      return { x: Math.random() * GAME.width, y: GAME.height - 40 };
    case 2:
      return { x: 40, y: Math.random() * GAME.height };
    default:
      return { x: GAME.width - 40, y: Math.random() * GAME.height };
  }
}
