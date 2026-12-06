/**
 * TechDebt — big gray cube enemy (slow, tanky, hits hard).
 */
import Phaser from 'phaser';
import { EnemyCubeLabel } from '../ui/EnemyCubeLabel';
import { EnemyHealthBar } from '../ui/EnemyHealthBar';
import type { Enemy } from './Enemy';

export const TECH_DEBT = {
  size: 56,
  color: 0x4a5568,
  hp: 8,
  speed: 70,
  damage: 2,
} as const;

export class TechDebt implements Enemy {
  readonly kind = 'techDebt' as const;
  readonly body: Phaser.GameObjects.Rectangle;
  readonly maxHp: number;
  hp: number;
  readonly speed: number;
  readonly damage: number;
  private readonly healthBar: EnemyHealthBar;
  private readonly cubeLabel: EnemyCubeLabel;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.maxHp = TECH_DEBT.hp;
    this.hp = TECH_DEBT.hp;
    this.speed = TECH_DEBT.speed;
    this.damage = TECH_DEBT.damage;
    this.body = scene.add.rectangle(x, y, TECH_DEBT.size, TECH_DEBT.size, TECH_DEBT.color);
    this.body.setStrokeStyle(2, 0xb44dff, 0.85);
    scene.physics.add.existing(this.body);
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setAllowGravity(false);
    this.healthBar = new EnemyHealthBar(scene, TECH_DEBT.size);
    this.cubeLabel = new EnemyCubeLabel(scene, TECH_DEBT.size);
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
    this.cubeLabel.sync(this.body.x, this.body.y, TECH_DEBT.size);
  }

  destroy(): void {
    this.cubeLabel.destroy();
    this.healthBar.destroy();
    this.body.destroy();
  }
}
