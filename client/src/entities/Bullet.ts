/**
 * Bullet — player projectile rectangle.
 * Spawned by CombatSystem (MVP-2).
 */
import Phaser from 'phaser';

export const BULLET = {
  size: 10,
  color: 0xfff566,
  speed: 520,
} as const;

export class Bullet {
  readonly body: Phaser.GameObjects.Rectangle;
  damage: number;
  pierceLeft: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    damage: number,
    pierceLeft = 0,
  ) {
    this.damage = damage;
    this.pierceLeft = pierceLeft;
    this.body = scene.add.rectangle(x, y, BULLET.size, BULLET.size, BULLET.color);
    scene.physics.add.existing(this.body);
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setAllowGravity(false);
  }

  setVelocity(vx: number, vy: number): void {
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setVelocity(vx, vy);
  }

  destroy(): void {
    this.body.destroy();
  }
}
