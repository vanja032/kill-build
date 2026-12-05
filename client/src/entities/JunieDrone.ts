/**
 * JunieDrone — orbiting companion (child of player container so it never jitters).
 * Powers: orbit contact → autonomous fire → multi-target.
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
  private multiTarget = false;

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

  setMultiTarget(enabled: boolean): void {
    this.multiTarget = enabled;
  }

  /** Half-size used for touch damage against enemies. */
  get hitRadius(): number {
    return UPGRADES.junie.size / 2;
  }

  /**
   * Advance orbit (local to player container). Fire only when armed.
   */
  update(
    deltaMs: number,
    targets: readonly { x: number; y: number }[],
    scene: Phaser.Scene,
  ): Bullet[] {
    this.angle += UPGRADES.junie.orbitSpeed * (deltaMs / 1000);
    this.syncOrbitPosition();
    const shots: Bullet[] = [];

    if (!this.canShoot) {
      return shots;
    }

    this.cooldownMs = Math.max(0, this.cooldownMs - deltaMs);
    if (this.cooldownMs > 0 || targets.length === 0) {
      return shots;
    }

    const origin = this.worldPosition();
    const sorted = [...targets].sort(
      (a, b) =>
        Phaser.Math.Distance.Squared(origin.x, origin.y, a.x, a.y) -
        Phaser.Math.Distance.Squared(origin.x, origin.y, b.x, b.y),
    );
    const pick = this.multiTarget ? sorted.slice(0, 3) : sorted.slice(0, 1);
    for (const t of pick) {
      const angle = Phaser.Math.Angle.Between(origin.x, origin.y, t.x, t.y);
      const bullet = new Bullet(scene, origin.x, origin.y, UPGRADES.junie.damage, 0);
      bullet.setVelocity(
        Math.cos(angle) * UPGRADES.junie.bulletSpeed,
        Math.sin(angle) * UPGRADES.junie.bulletSpeed,
      );
      shots.push(bullet);
    }
    this.cooldownMs = this.fireRateMs;
    return shots;
  }

  destroy(): void {
    this.body.destroy();
  }

  private syncOrbitPosition(): void {
    const r = UPGRADES.junie.orbitRadius;
    this.body.setPosition(Math.cos(this.angle) * r, Math.sin(this.angle) * r);
  }

  /** World-space center of the orbiting cube. */
  worldPosition(): { x: number; y: number } {
    const parent = this.body.parentContainer;
    if (parent) {
      return { x: parent.x + this.body.x, y: parent.y + this.body.y };
    }
    return { x: this.body.x, y: this.body.y };
  }
}
