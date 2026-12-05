/**
 * CombatSystem — auto-fire in the player's facing direction only (D-017).
 */
import Phaser from 'phaser';
import { Bullet, BULLET } from '../entities/Bullet';
import { PLAYER } from '../config/constants';

export interface CombatPlayer {
  x: number;
  y: number;
  damage: number;
  /** Unit aim vector — bullets travel this way. */
  facingX: number;
  facingY: number;
}

export class CombatSystem {
  private cooldownMs = 0;
  private readonly bullets: Bullet[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly fireRateMs: number = PLAYER.fireRateMs,
  ) {}

  get activeBullets(): readonly Bullet[] {
    return this.bullets;
  }

  /**
   * Tick cooldown and fire along facing when ready.
   * Returns the new bullet, or null if none fired.
   */
  update(deltaMs: number, player: CombatPlayer): Bullet | null {
    this.cooldownMs = Math.max(0, this.cooldownMs - deltaMs);
    this.cullOutOfBounds();

    const aimLen = Math.hypot(player.facingX, player.facingY);
    if (this.cooldownMs > 0 || aimLen === 0) {
      return null;
    }

    this.cooldownMs = this.fireRateMs;
    const nx = player.facingX / aimLen;
    const ny = player.facingY / aimLen;
    const bullet = new Bullet(this.scene, player.x, player.y, player.damage);
    bullet.setVelocity(nx * BULLET.speed, ny * BULLET.speed);
    this.bullets.push(bullet);
    return bullet;
  }

  removeBullet(bullet: Bullet): void {
    this.forgetBullet(bullet);
    if (bullet.body.active) {
      bullet.destroy();
    }
  }

  forgetBullet(bullet: Bullet): void {
    const idx = this.bullets.indexOf(bullet);
    if (idx >= 0) {
      this.bullets.splice(idx, 1);
    }
  }

  destroy(): void {
    for (const b of this.bullets) {
      b.destroy();
    }
    this.bullets.length = 0;
  }

  private cullOutOfBounds(): void {
    const { width, height } = this.scene.scale;
    const margin = 40;
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const b = this.bullets[i];
      if (
        b.body.x < -margin ||
        b.body.y < -margin ||
        b.body.x > width + margin ||
        b.body.y > height + margin
      ) {
        b.destroy();
        this.bullets.splice(i, 1);
      }
    }
  }
}
