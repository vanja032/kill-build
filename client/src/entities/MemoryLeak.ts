/**
 * MemoryLeak — grows size / HP / speed over time.
 */
import Phaser from 'phaser';
import { EnemyHealthBar } from '../ui/EnemyHealthBar';
import type { Enemy } from './Enemy';

export class MemoryLeak implements Enemy {
  readonly kind = 'memoryLeak' as const;
  readonly body: Phaser.GameObjects.Rectangle;
  maxHp: number;
  hp: number;
  speed: number;
  readonly damage = 1;
  private growth = 0;
  private healthBar: EnemyHealthBar;
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    this.maxHp = 3;
    this.hp = 3;
    this.speed = 100;
    this.body = scene.add.rectangle(x, y, 28, 28, 0x7c3aed);
    this.body.setStrokeStyle(2, 0xc4b5fd, 0.9);
    scene.physics.add.existing(this.body);
    (this.body.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.healthBar = new EnemyHealthBar(scene, 28);
    this.syncHealthBar();
  }

  get x(): number {
    return this.body.x;
  }

  get y(): number {
    return this.body.y;
  }

  setVelocity(vx: number, vy: number): void {
    (this.body.body as Phaser.Physics.Arcade.Body).setVelocity(vx, vy);
  }

  chase(targetX: number, targetY: number): void {
    const angle = Phaser.Math.Angle.Between(this.body.x, this.body.y, targetX, targetY);
    this.setVelocity(Math.cos(angle) * this.speed, Math.sin(angle) * this.speed);
  }

  tick(deltaMs: number): void {
    this.growth += deltaMs;
    if (this.growth < 2500 || this.body.displayWidth >= 64) {
      return;
    }
    this.growth = 0;
    const next = Math.min(64, this.body.displayWidth + 6);
    this.body.setDisplaySize(next, next);
    const body = this.body.body as Phaser.Physics.Arcade.Body;
    body.setSize(next, next);
    this.maxHp += 1;
    this.hp += 1;
    this.speed = Math.min(160, this.speed + 8);
    this.healthBar.destroy();
    this.healthBar = new EnemyHealthBar(this.scene, next);
    this.syncHealthBar();
  }

  syncHealthBar(): void {
    this.healthBar.sync(this.body.x, this.body.y, this.hp, this.maxHp);
  }

  destroy(): void {
    this.healthBar.destroy();
    this.body.destroy();
  }
}
