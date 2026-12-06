/**
 * KillFx — short neon burst when an enemy dies (pooled, mobile-friendly).
 */
import Phaser from 'phaser';
import { NEON_HEX } from '../config/theme';

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

interface Ring {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  color: number;
}

export interface KillFxOptions {
  /** Shards spawned per burst (default 8). */
  shardsPerBurst?: number;
  maxShards?: number;
  maxRings?: number;
  /** Soft drop when many kills land in one frame (default unlimited). */
  maxBurstsPerFrame?: number;
}

export class KillFx {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly shards: Shard[] = [];
  private readonly rings: Ring[] = [];
  private readonly shardsPerBurst: number;
  private readonly maxShards: number;
  private readonly maxRings: number;
  private readonly maxBurstsPerFrame: number;
  private burstsThisFrame = 0;
  private dirty = false;
  private cleared = true;

  constructor(scene: Phaser.Scene, opts: KillFxOptions = {}) {
    this.gfx = scene.add.graphics().setDepth(8);
    this.shardsPerBurst = opts.shardsPerBurst ?? 8;
    this.maxShards = opts.maxShards ?? 64;
    this.maxRings = opts.maxRings ?? 10;
    this.maxBurstsPerFrame = opts.maxBurstsPerFrame ?? Number.POSITIVE_INFINITY;
  }

  /** Expanding combat ring (TeamCity pulse / fuse / explode) — no shard spam. */
  pulse(x: number, y: number, maxR: number, color: number = NEON_HEX.cyan): void {
    this.rings.push({
      x,
      y,
      r: Math.max(6, maxR * 0.12),
      maxR: Math.max(16, maxR),
      life: 0.38,
      color,
    });
    while (this.rings.length > this.maxRings) {
      this.rings.shift();
    }
    this.dirty = true;
    this.cleared = false;
  }

  /** Spawn a compact kill burst at world position. */
  burst(x: number, y: number, color: number = NEON_HEX.hot): void {
    if (this.burstsThisFrame >= this.maxBurstsPerFrame) {
      return;
    }
    this.burstsThisFrame += 1;
    const n = this.shardsPerBurst;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 90 + Math.random() * 160;
      this.shards.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0.22 + Math.random() * 0.18,
        maxLife: 0.4,
        size: 2 + Math.random() * 2.5,
        color: i % 3 === 0 ? NEON_HEX.cyan : i % 3 === 1 ? color : NEON_HEX.yellow,
      });
    }
    this.rings.push({
      x,
      y,
      r: 4,
      maxR: 28 + Math.random() * 12,
      life: 0.28,
      color,
    });
    while (this.shards.length > this.maxShards) {
      this.shards.shift();
    }
    while (this.rings.length > this.maxRings) {
      this.rings.shift();
    }
    this.dirty = true;
    this.cleared = false;
  }

  update(deltaMs: number): void {
    this.burstsThisFrame = 0;
    if (this.shards.length === 0 && this.rings.length === 0) {
      if (!this.cleared) {
        this.gfx.clear();
        this.cleared = true;
        this.dirty = false;
      }
      return;
    }

    const dt = deltaMs / 1000;
    for (let i = this.shards.length - 1; i >= 0; i -= 1) {
      const s = this.shards[i]!;
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.92;
      s.vy *= 0.92;
      if (s.life <= 0) {
        const last = this.shards.pop()!;
        if (i < this.shards.length) {
          this.shards[i] = last;
        }
      }
    }
    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const r = this.rings[i]!;
      r.life -= dt;
      r.r += (r.maxR - r.r) * Math.min(1, dt * 8);
      if (r.life <= 0) {
        const last = this.rings.pop()!;
        if (i < this.rings.length) {
          this.rings[i] = last;
        }
      }
    }
    this.dirty = true;
    this.redraw();
  }

  destroy(): void {
    this.gfx.destroy();
  }

  private redraw(): void {
    if (!this.dirty) {
      return;
    }
    this.dirty = false;
    const g = this.gfx;
    g.clear();
    if (this.shards.length === 0 && this.rings.length === 0) {
      this.cleared = true;
      return;
    }
    this.cleared = false;
    for (const r of this.rings) {
      const a = Math.max(0, Math.min(1, r.life / 0.38)) * 0.55;
      g.lineStyle(2, r.color, a);
      g.strokeCircle(r.x, r.y, r.r);
    }
    for (const s of this.shards) {
      const a = Math.max(0, s.life / s.maxLife);
      g.fillStyle(s.color, a);
      g.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
  }
}
