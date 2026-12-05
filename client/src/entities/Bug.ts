/**
 * Bug — small red cube enemy (fast, low HP, swarms).
 */
import Phaser from 'phaser';
import { EnemyHealthBar } from '../ui/EnemyHealthBar';
import type { Enemy } from './Enemy';

export const BUG = {
  size: 22,
  color: 0xff3366,
  hp: 2,
  speed: 155,
  damage: 1,
} as const;

export class Bug implements Enemy {
  readonly kind = 'bug' as const;
  readonly body: Phaser.GameObjects.Rectangle;
  readonly maxHp: number;
  hp: number;
  readonly speed: number;
  readonly damage: number;
  private readonly healthBar: EnemyHealthBar;

  constructor(scene: Phaser.Scene, x: number, y: number, stats: Partial<typeof BUG> = {}) {
    const size = stats.size ?? BUG.size;
    const color = stats.color ?? BUG.color;
    this.maxHp = stats.hp ?? BUG.hp;
    this.hp = this.maxHp;
    this.speed = stats.speed ?? BUG.speed;
    this.damage = stats.damage ?? BUG.damage;
    this.body = scene.add.rectangle(x, y, size, size, color);
    this.body.setStrokeStyle(1, 0xffe566, 0.7);
    scene.physics.add.existing(this.body);
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setAllowGravity(false);
    this.healthBar = new EnemyHealthBar(scene, size);
    this.syncHealthBar();
  }

  get x(): number {
    return this.body.x;
  }

  get y(): number {
    return this.body.y;
  }

  setVelocity(vx: number, vy: number): void {
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setVelocity(vx, vy);
  }

  chase(targetX: number, targetY: number): void {
    const angle = Phaser.Math.Angle.Between(this.body.x, this.body.y, targetX, targetY);
    this.setVelocity(Math.cos(angle) * this.speed, Math.sin(angle) * this.speed);
  }

  syncHealthBar(): void {
    this.healthBar.sync(this.body.x, this.body.y, this.hp, this.maxHp);
  }

  destroy(): void {
    this.healthBar.destroy();
    this.body.destroy();
  }
}
