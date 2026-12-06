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

export class KillFx {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly shards: Shard[] = [];
  private readonly rings: Ring[] = [];

  constructor(scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(8);
  }

  /** Expanding ring for RubyMine / TeamCity AoE (no shards). */
  pulse(x: number, y: number, radius: number, color: number = NEON_HEX.hot): void {
    this.rings.push({
      x,
      y,
      r: Math.max(8, radius * 0.25),
      maxR: Math.max(24, radius),
      life: 0.4,
      color,
    });
    while (this.rings.length > 10) {
      this.rings.shift();
    }
  }

  /** Spawn a compact kill burst at world position. */
  burst(x: number, y: number, color: number = NEON_HEX.hot): void {
    const n = 8;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 90 + Math.random() * 160;
      this.shards.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.5,
        size: 2 + Math.random() * 3,
        color: i % 3 === 0 ? NEON_HEX.cyan : i % 3 === 1 ? color : NEON_HEX.yellow,
      });
    }
    this.rings.push({
      x,
      y,
      r: 4,
      maxR: 36 + Math.random() * 16,
      life: 0.35,
      color,
    });
    // Cap total FX for mobile
    while (this.shards.length > 64) {
      this.shards.shift();
    }
    while (this.rings.length > 10) {
      this.rings.shift();
    }
  }

  update(deltaMs: number): void {
    const dt = deltaMs / 1000;
    for (let i = this.shards.length - 1; i >= 0; i -= 1) {
      const s = this.shards[i];
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.92;
      s.vy *= 0.92;
      if (s.life <= 0) {
        this.shards.splice(i, 1);
      }
    }
    for (let i = this.rings.length - 1; i >= 0; i -= 1) {
      const r = this.rings[i];
      r.life -= dt;
      r.r += (r.maxR - r.r) * Math.min(1, dt * 8);
      if (r.life <= 0) {
        this.rings.splice(i, 1);
      }
    }
    this.redraw();
  }

  destroy(): void {
    this.gfx.destroy();
  }

  private redraw(): void {
    const g = this.gfx;
    g.clear();
    for (const r of this.rings) {
      const a = Math.max(0, r.life / 0.35) * 0.65;
      g.lineStyle(2, r.color, a);
      g.strokeCircle(r.x, r.y, r.r);
      g.lineStyle(6, r.color, a * 0.2);
      g.strokeCircle(r.x, r.y, r.r);
    }
    for (const s of this.shards) {
      const a = Math.max(0, s.life / s.maxLife);
      g.fillStyle(s.color, a);
      g.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
  }
}
