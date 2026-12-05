/**
 * CombatSystem — auto-fire along facing; supports parallel / multidir / burst.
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
  vx: number;
  vy: number;
  pierceLeft?: number;
  /** Extra parallel shots beside the main aim (GoLand). */
  parallelExtra?: number;
  /** Multidirectional spokes (dotCover). 1 = aim only. */
  multidir?: number;
  /** Shots per trigger (PhpStorm). */
  burstCount?: number;
}

export class CombatSystem {
  private cooldownMs = 0;
  private fireRateMs: number;
  private readonly bullets: Bullet[] = [];
  private burstLeft = 0;
  private burstGapMs = 0;
  private burstFacingX = 1;
  private burstFacingY = 0;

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

  update(deltaMs: number, player: CombatPlayer): Bullet[] {
    this.cooldownMs = Math.max(0, this.cooldownMs - deltaMs);
    this.cullOutOfBounds();
    const spawned: Bullet[] = [];

    if (this.burstLeft > 0) {
      this.burstGapMs -= deltaMs;
      if (this.burstGapMs <= 0) {
        this.burstLeft -= 1;
        this.burstGapMs = 55;
        spawned.push(
          ...this.spawnPattern(player, this.burstFacingX, this.burstFacingY),
        );
      }
      return spawned;
    }

    const aimLen = Math.hypot(player.facingX, player.facingY);
    if (this.cooldownMs > 0 || aimLen < 0.001) {
      return spawned;
    }

    this.cooldownMs = this.fireRateMs;
    const nx = player.facingX / aimLen;
    const ny = player.facingY / aimLen;
    const burst = Math.max(1, player.burstCount ?? 1);
    if (burst > 1) {
      this.burstLeft = burst - 1;
      this.burstGapMs = 55;
      this.burstFacingX = nx;
      this.burstFacingY = ny;
    }
    spawned.push(...this.spawnPattern(player, nx, ny));
    return spawned;
  }

  private spawnPattern(player: CombatPlayer, nx: number, ny: number): Bullet[] {
    const out: Bullet[] = [];
    const dirs = Math.max(1, player.multidir ?? 1);
    if (dirs <= 1) {
      out.push(this.spawnOne(player, nx, ny));
      const extra = player.parallelExtra ?? 0;
      if (extra > 0) {
        const ang = Math.atan2(ny, nx);
        for (let i = 1; i <= extra; i += 1) {
          const spread = 0.22 * i;
          out.push(this.spawnOne(player, Math.cos(ang + spread), Math.sin(ang + spread)));
          if (i < extra || extra > 1) {
            out.push(this.spawnOne(player, Math.cos(ang - spread), Math.sin(ang - spread)));
          }
        }
      }
      return out;
    }

    const base = Math.atan2(ny, nx);
    for (let i = 0; i < dirs; i += 1) {
      const a = base + (i * Math.PI * 2) / dirs;
      out.push(this.spawnOne(player, Math.cos(a), Math.sin(a)));
    }
    return out;
  }

  private spawnOne(player: CombatPlayer, nx: number, ny: number): Bullet {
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
    bullet.setVelocity(nx * BULLET.speed + player.vx, ny * BULLET.speed + player.vy);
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
