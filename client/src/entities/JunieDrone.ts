/**
 * JunieDrone — orbiting companion (child of player container so it never jitters).
 * Shooting unlocks at Junie stack ≥ 2.
 */
import Phaser from 'phaser';
import { UPGRADES } from '../config/constants';
import { Bullet } from './Bullet';

export class JunieDrone {
  readonly body: Phaser.GameObjects.Rectangle;
  private angle = 0;
  private cooldownMs = 0;
  private fireRateMs: number;
  private canShoot = false;

  constructor(scene: Phaser.Scene, fireRateMs: number) {
    this.fireRateMs = fireRateMs;
    const { size, color } = UPGRADES.junie;
    this.body = scene.add.rectangle(0, 0, size, size, color);
    this.body.setStrokeStyle(2, 0xe8f7ff, 0.9);
    this.body.setDepth(5);
    this.syncOrbitPosition();
  }

  setFireRate(ms: number): void {
    this.fireRateMs = ms;
  }

  setCanShoot(enabled: boolean): void {
    this.canShoot = enabled;
  }

  /**
   * Advance orbit (local to player container). Fire only when armed.
   * Returns a new bullet or null.
   */
  update(
    deltaMs: number,
    targets: readonly { x: number; y: number }[],
    scene: Phaser.Scene,
  ): Bullet | null {
    this.angle += UPGRADES.junie.orbitSpeed * (deltaMs / 1000);
    this.syncOrbitPosition();

    if (!this.canShoot) {
      return null;
    }

    this.cooldownMs = Math.max(0, this.cooldownMs - deltaMs);
    if (this.cooldownMs > 0 || targets.length === 0) {
      return null;
    }

    const origin = this.worldPosition();
    let nearest = targets[0];
    let best = Infinity;
    for (const t of targets) {
      const d = Phaser.Math.Distance.Squared(origin.x, origin.y, t.x, t.y);
      if (d < best) {
        best = d;
        nearest = t;
      }
    }

    const angle = Phaser.Math.Angle.Between(origin.x, origin.y, nearest.x, nearest.y);
    const bullet = new Bullet(
      scene,
      origin.x,
      origin.y,
      UPGRADES.junie.damage,
      0,
    );
    bullet.setVelocity(
      Math.cos(angle) * UPGRADES.junie.bulletSpeed,
      Math.sin(angle) * UPGRADES.junie.bulletSpeed,
    );
    this.cooldownMs = this.fireRateMs;
    return bullet;
  }

  destroy(): void {
    this.body.destroy();
  }

  private syncOrbitPosition(): void {
    const r = UPGRADES.junie.orbitRadius;
    this.body.setPosition(Math.cos(this.angle) * r, Math.sin(this.angle) * r);
  }

  private worldPosition(): { x: number; y: number } {
    const parent = this.body.parentContainer;
    if (parent) {
      return { x: parent.x + this.body.x, y: parent.y + this.body.y };
    }
    return { x: this.body.x, y: this.body.y };
  }
}
