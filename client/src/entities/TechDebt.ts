/**
 * TechDebt — big gray cube enemy (slow, tanky, hits hard).
 */
import Phaser from 'phaser';

export const TECH_DEBT = {
  size: 56,
  color: 0x8b949e,
  /** Draft until balance lock. */
  hp: 5,
  speed: 70,
  damage: 2,
} as const;

export class TechDebt {
  readonly body: Phaser.GameObjects.Rectangle;
  hp: number;
  readonly speed: number;
  readonly damage: number;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.hp = TECH_DEBT.hp;
    this.speed = TECH_DEBT.speed;
    this.damage = TECH_DEBT.damage;
    this.body = scene.add.rectangle(x, y, TECH_DEBT.size, TECH_DEBT.size, TECH_DEBT.color);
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
