/**
 * Bug — small red cube enemy (fast, low HP, swarms).
 */
import Phaser from 'phaser';

export const BUG = {
  size: 22,
  color: 0xe5534b,
  /** Draft until balance lock. */
  hp: 1,
  speed: 140,
  damage: 1,
} as const;

export class Bug {
  readonly body: Phaser.GameObjects.Rectangle;
  hp: number;
  readonly speed: number;
  readonly damage: number;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.hp = BUG.hp;
    this.speed = BUG.speed;
    this.damage = BUG.damage;
    this.body = scene.add.rectangle(x, y, BUG.size, BUG.size, BUG.color);
    scene.physics.add.existing(this.body);
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setAllowGravity(false);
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

  destroy(): void {
    this.body.destroy();
  }
}
