/**
 * AirAgent — autonomous companion that chases and shoots nearest enemies.
 */
import Phaser from 'phaser';
import { UPGRADES } from '../config/constants';
import { Bullet } from './Bullet';

export class AirAgent {
  readonly body: Phaser.GameObjects.Rectangle;
  private cooldownMs = 0;
  private readonly speed: number;
  private fireRateMs: number;

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    y: number,
    fireRateMs: number = UPGRADES.air.fireRateMs,
  ) {
    this.speed = UPGRADES.air.speed;
    this.fireRateMs = fireRateMs;
    this.body = scene.add.rectangle(x, y, UPGRADES.air.size, UPGRADES.air.size, UPGRADES.air.color);
    this.body.setStrokeStyle(1, 0xccffcc, 0.9);
    scene.physics.add.existing(this.body);
    (this.body.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
  }

  setFireRate(ms: number): void {
    this.fireRateMs = Math.max(80, ms);
  }

  get x(): number {
    return this.body.x;
  }

  get y(): number {
    return this.body.y;
  }

  update(
    deltaMs: number,
    targets: { x: number; y: number }[],
    playerX: number,
    playerY: number,
  ): Bullet | null {
    this.cooldownMs = Math.max(0, this.cooldownMs - deltaMs);
    let nearest: { x: number; y: number } | null = null;
    let best = Number.POSITIVE_INFINITY;
    for (const t of targets) {
      const d = Phaser.Math.Distance.Squared(this.body.x, this.body.y, t.x, t.y);
      if (d < best) {
        best = d;
        nearest = t;
      }
    }
    const tx = nearest?.x ?? playerX;
    const ty = nearest?.y ?? playerY;
    const ang = Phaser.Math.Angle.Between(this.body.x, this.body.y, tx, ty);
    (this.body.body as Phaser.Physics.Arcade.Body).setVelocity(
      Math.cos(ang) * this.speed,
      Math.sin(ang) * this.speed,
    );

    if (!nearest || this.cooldownMs > 0) {
      return null;
    }
    this.cooldownMs = this.fireRateMs;
    const bullet = new Bullet(this.scene, this.body.x, this.body.y, UPGRADES.air.damage, 0);
    bullet.setVelocity(
      Math.cos(ang) * UPGRADES.air.bulletSpeed,
      Math.sin(ang) * UPGRADES.air.bulletSpeed,
    );
    return bullet;
  }

  destroy(): void {
    this.body.destroy();
  }
}
