/**
 * CriticalBug — faster, punchier Bug variant.
 */
import Phaser from 'phaser';
import { EnemyCubeLabel } from '../ui/EnemyCubeLabel';
import { EnemyHealthBar } from '../ui/EnemyHealthBar';
import type { Enemy } from './Enemy';

export class CriticalBug implements Enemy {
  readonly kind = 'criticalBug' as const;
  readonly body: Phaser.GameObjects.Rectangle;
  readonly maxHp = 2;
  hp = 2;
  readonly speed = 210;
  readonly damage = 2;
  private readonly healthBar: EnemyHealthBar;
  private readonly cubeLabel: EnemyCubeLabel;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.body = scene.add.rectangle(x, y, 20, 20, 0xff0044);
    this.body.setStrokeStyle(2, 0xffe566, 1);
    scene.physics.add.existing(this.body);
    (this.body.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.healthBar = new EnemyHealthBar(scene, 20);
    this.cubeLabel = new EnemyCubeLabel(scene, 20);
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

  syncHealthBar(): void {
    this.healthBar.sync(this.body.x, this.body.y, this.hp, this.maxHp);
    this.cubeLabel.sync(this.body.x, this.body.y, 20);
  }

  destroy(): void {
    this.cubeLabel.destroy();
    this.healthBar.destroy();
    this.body.destroy();
  }
}
