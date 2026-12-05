/**
 * Bullet — player projectile; launches immediately at full speed.
 */
import Phaser from 'phaser';

export const BULLET = {
  size: 10,
  color: 0xffe566,
  speed: 780,
} as const;

export class Bullet {
  readonly body: Phaser.GameObjects.Rectangle;
  damage: number;
  pierceLeft: number;
  private readonly hitTargets = new WeakSet<object>();

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    damage: number,
    pierceLeft = 0,
  ) {
    this.damage = damage;
    this.pierceLeft = pierceLeft;
    this.body = scene.add.rectangle(x, y, BULLET.size, BULLET.size * 0.7, BULLET.color);
    this.body.setStrokeStyle(1, 0xffffff, 0.9);
    this.body.setDepth(6);
    scene.physics.add.existing(this.body);
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setAllowGravity(false);
    physicsBody.setBounce(0, 0);
    // Sync arcade body to sprite immediately (avoids a one-frame hitch).
    physicsBody.reset(x, y);
  }

  alreadyHit(target: object): boolean {
    return this.hitTargets.has(target);
  }

  markHit(target: object): void {
    this.hitTargets.add(target);
  }

  setVelocity(vx: number, vy: number): void {
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setVelocity(vx, vy);
    // Face travel direction so the streak reads as a shot, not a vibrating cube.
    this.body.setRotation(Math.atan2(vy, vx));
  }

  destroy(): void {
    this.body.destroy();
  }
}
