/**
 * ProductionError — explodes near the player for area damage.
 */
import Phaser from 'phaser';
import { EnemyCubeLabel } from '../ui/EnemyCubeLabel';
import { EnemyHealthBar } from '../ui/EnemyHealthBar';
import type { Enemy } from './Enemy';

export class ProductionError implements Enemy {
  readonly kind = 'productionError' as const;
  readonly body: Phaser.GameObjects.Rectangle;
  readonly maxHp = 4;
  hp = 4;
  readonly speed = 110;
  readonly damage = 2;
  /** When true, GameScene should apply AoE and remove this enemy. */
  fused = false;
  private readonly healthBar: EnemyHealthBar;
  private readonly cubeLabel: EnemyCubeLabel;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.body = scene.add.rectangle(x, y, 34, 34, 0xf97316);
    this.body.setStrokeStyle(2, 0xffedd5, 0.95);
    scene.physics.add.existing(this.body);
    (this.body.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.healthBar = new EnemyHealthBar(scene, 34);
    this.cubeLabel = new EnemyCubeLabel(scene, 34);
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

  tick(_deltaMs: number, playerX: number, playerY: number): void {
    const dist = Phaser.Math.Distance.Between(this.body.x, this.body.y, playerX, playerY);
    if (dist < 70) {
      this.fused = true;
    }
  }

  syncHealthBar(): void {
    this.healthBar.sync(this.body.x, this.body.y, this.hp, this.maxHp);
    this.cubeLabel.sync(this.body.x, this.body.y, 34);
  }

  destroy(): void {
    this.cubeLabel.destroy();
    this.healthBar.destroy();
    this.body.destroy();
  }
}
