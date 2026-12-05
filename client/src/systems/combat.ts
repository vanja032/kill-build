/**
 * CombatSystem — auto-fire along facing; shots inherit player velocity so they
 * leave cleanly instead of vibrating next to a moving body.
 */
import Phaser from 'phaser';
import { Bullet, BULLET } from '../entities/Bullet';
import { PLAYER } from '../config/constants';

export interface CombatPlayer {
  x: number;
  y: number;
  damage: number;
  facingX: number;
  facingY: number;
  /** Current movement velocity — added to shot so muzzle stays locked while moving. */
  vx: number;
  vy: number;
  pierceLeft?: number;
}

export class CombatSystem {
  private cooldownMs = 0;
  private fireRateMs: number;
  private readonly bullets: Bullet[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    fireRateMs: number = PLAYER.fireRateMs,
  ) {
    this.fireRateMs = fireRateMs;
  }

  get activeBullets(): readonly Bullet[] {
    return this.bullets;
  }

  setFireRate(ms: number): void {
    this.fireRateMs = Math.max(80, ms);
  }

  trackBullet(bullet: Bullet): void {
    this.bullets.push(bullet);
  }

  update(deltaMs: number, player: CombatPlayer): Bullet | null {
    this.cooldownMs = Math.max(0, this.cooldownMs - deltaMs);
    this.cullOutOfBounds();

    const aimLen = Math.hypot(player.facingX, player.facingY);
    if (this.cooldownMs > 0 || aimLen < 0.001) {
      return null;
    }

    this.cooldownMs = this.fireRateMs;
    const nx = player.facingX / aimLen;
    const ny = player.facingY / aimLen;
    // Clear of the cube — immediate launch, no “stuck on body” frame.
    const muzzle = PLAYER.size * 0.9;
    const bx = player.x + nx * muzzle;
    const by = player.y + ny * muzzle;
    const bullet = new Bullet(
      this.scene,
      bx,
      by,
      player.damage,
      player.pierceLeft ?? 0,
    );
    // Inherit ship velocity so the shot doesn’t lag/shake relative to movement.
    bullet.setVelocity(
      nx * BULLET.speed + player.vx,
      ny * BULLET.speed + player.vy,
    );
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
    const bounds = this.scene.physics.world.bounds;
    const margin = 120;
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const b = this.bullets[i];
      if (
        b.body.x < bounds.x - margin ||
        b.body.y < bounds.y - margin ||
        b.body.x > bounds.right + margin ||
        b.body.y > bounds.bottom + margin
      ) {
        b.destroy();
        this.bullets.splice(i, 1);
      }
    }
  }
}
