/**
 * Bug — small red cube enemy (fast, low HP, swarms).
 */
import Phaser from 'phaser';
import { EnemyHealthBar } from '../ui/EnemyHealthBar';

export const BUG = {
  size: 22,
  color: 0xff3366,
  /** Draft until balance lock. */
  hp: 1,
  speed: 140,
  damage: 1,
} as const;

export class Bug {
  readonly body: Phaser.GameObjects.Rectangle;
  readonly maxHp: number;
  hp: number;
  readonly speed: number;
  readonly damage: number;
  private readonly healthBar: EnemyHealthBar;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.maxHp = BUG.hp;
    this.hp = BUG.hp;
    this.speed = BUG.speed;
    this.damage = BUG.damage;
    this.body = scene.add.rectangle(x, y, BUG.size, BUG.size, BUG.color);
    this.body.setStrokeStyle(1, 0xffe566, 0.7);
    scene.physics.add.existing(this.body);
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setAllowGravity(false);
    this.healthBar = new EnemyHealthBar(scene, BUG.size);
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

  /** Keep the floating HP bar glued above the cube. */
  syncHealthBar(): void {
    this.healthBar.sync(this.body.x, this.body.y, this.hp, this.maxHp);
  }

  destroy(): void {
    this.healthBar.destroy();
    this.body.destroy();
  }
}
