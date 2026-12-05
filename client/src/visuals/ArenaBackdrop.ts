/**
 * ArenaBackdrop — animated neon void floor for the large follow-camera arena.
 * Lightweight: one Graphics redraw per frame, capped FX for mobile.
 */
import Phaser from 'phaser';
import { GAME } from '../config/constants';
import { NEON_HEX } from '../config/theme';

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  phase: number;
}

interface DriftOrb {
  x: number;
  y: number;
  r: number;
  color: number;
  phase: number;
  speed: number;
}

interface Streak {
  x: number;
  y: number;
  len: number;
  speed: number;
  color: number;
  alpha: number;
}

interface Hub {
  x: number;
  y: number;
  phase: number;
}

interface PulseRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  color: number;
}

export class ArenaBackdrop {
  /** Static void — not cleared each frame (avoids flash when gfx redraws). */
  private readonly floor: Phaser.GameObjects.Rectangle;
  private readonly playFloor: Phaser.GameObjects.Rectangle;
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly border: Phaser.GameObjects.Rectangle;
  private readonly inner: Phaser.GameObjects.Rectangle;
  private readonly motes: Mote[] = [];
  private readonly orbs: DriftOrb[] = [];
  private readonly streaks: Streak[] = [];
  private readonly hubs: Hub[] = [];
  private readonly pulses: PulseRing[] = [];
  private t = 0;
  private gridShift = 0;
  private scanY = 0;
  private scanX = 0;
  private pulseAcc = 0;
  private worldW = 0;
  private worldH = 0;
  private inset = GAME.arenaInset;

  constructor(scene: Phaser.Scene) {
    this.floor = scene.add
      .rectangle(0, 0, 10, 10, NEON_HEX.bg, 1)
      .setDepth(-5)
      .setScrollFactor(1);
    this.playFloor = scene.add
      .rectangle(0, 0, 10, 10, NEON_HEX.arena, 0.45)
      .setDepth(-4)
      .setScrollFactor(1);
    this.gfx = scene.add.graphics().setDepth(-3).setScrollFactor(1);
    this.border = scene.add
      .rectangle(0, 0, 10, 10, NEON_HEX.arena, 0.35)
      .setStrokeStyle(2, NEON_HEX.cyan, 0.7)
      .setDepth(-2);
    this.inner = scene.add
      .rectangle(0, 0, 10, 10, NEON_HEX.bg, 0)
      .setStrokeStyle(1, NEON_HEX.cyan, 0.22)
      .setDepth(-1);
  }

  layout(worldW: number, worldH: number): void {
    this.worldW = worldW;
    this.worldH = worldH;
    const inset = this.inset;
    const playW = Math.max(1, worldW - inset * 2);
    const playH = Math.max(1, worldH - inset * 2);

    this.floor.setPosition(worldW / 2, worldH / 2);
    this.floor.setSize(worldW, worldH);
    this.playFloor.setPosition(worldW / 2, worldH / 2);
    this.playFloor.setSize(playW, playH);
    this.border.setPosition(worldW / 2, worldH / 2);
    this.border.setSize(playW, playH);
    this.inner.setPosition(worldW / 2, worldH / 2);
    this.inner.setSize(Math.max(1, playW - 10), Math.max(1, playH - 10));

    this.motes.length = 0;
    this.orbs.length = 0;
    this.streaks.length = 0;
    this.hubs.length = 0;
    this.pulses.length = 0;

    for (let i = 0; i < 32; i += 1) {
      this.motes.push({
        x: inset + Math.random() * playW,
        y: inset + Math.random() * playH,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 18,
        size: 1.5 + Math.random() * 2.5,
        color: Math.random() < 0.55 ? NEON_HEX.cyan : Math.random() < 0.7 ? NEON_HEX.magenta : NEON_HEX.lime,
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (let i = 0; i < 14; i += 1) {
      this.streaks.push({
        x: inset + Math.random() * playW,
        y: inset + Math.random() * playH,
        len: 18 + Math.random() * 42,
        speed: 40 + Math.random() * 70,
        color: Math.random() < 0.6 ? NEON_HEX.cyan : NEON_HEX.magenta,
        alpha: 0.12 + Math.random() * 0.18,
      });
    }

    const step = 56 * 2;
    for (let x = inset + step; x < worldW - inset; x += step) {
      for (let y = inset + step; y < worldH - inset; y += step) {
        if (Math.random() < 0.45) {
          this.hubs.push({ x, y, phase: Math.random() * Math.PI * 2 });
        }
      }
    }

    this.orbs.push(
      {
        x: worldW * 0.28,
        y: worldH * 0.35,
        r: 140,
        color: NEON_HEX.cyan,
        phase: 0,
        speed: 0.18,
      },
      {
        x: worldW * 0.72,
        y: worldH * 0.62,
        r: 160,
        color: NEON_HEX.magenta,
        phase: 1.7,
        speed: 0.14,
      },
      {
        x: worldW * 0.5,
        y: worldH * 0.78,
        r: 110,
        color: NEON_HEX.violet,
        phase: 3.1,
        speed: 0.11,
      },
      {
        x: worldW * 0.4,
        y: worldH * 0.22,
        r: 90,
        color: NEON_HEX.lime,
        phase: 4.2,
        speed: 0.16,
      },
    );
    this.scanY = inset;
    this.scanX = inset;
    this.redraw();
  }

  update(deltaMs: number): void {
    if (this.worldW < 2) {
      return;
    }
    const dt = deltaMs / 1000;
    this.t += dt;
    this.gridShift = (this.gridShift + dt * 12) % 56;
    this.scanY += dt * 55;
    this.scanX += dt * 42;
    if (this.scanY > this.worldH - this.inset) {
      this.scanY = this.inset;
    }
    if (this.scanX > this.worldW - this.inset) {
      this.scanX = this.inset;
    }

    const left = this.inset;
    const top = this.inset;
    const right = this.worldW - this.inset;
    const bottom = this.worldH - this.inset;

    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.phase += dt * 2.4;
      if (m.x < left) m.x = right;
      else if (m.x > right) m.x = left;
      if (m.y < top) m.y = bottom;
      else if (m.y > bottom) m.y = top;
    }

    for (const s of this.streaks) {
      s.y += s.speed * dt;
      if (s.y - s.len > bottom) {
        s.y = top;
        s.x = left + Math.random() * (right - left);
      }
    }

    for (const hub of this.hubs) {
      hub.phase += dt * 1.8;
    }

    for (const orb of this.orbs) {
      orb.phase += dt * orb.speed;
      orb.x += Math.cos(orb.phase) * 8 * dt;
      orb.y += Math.sin(orb.phase * 0.85) * 6 * dt;
    }

    this.pulseAcc += dt;
    if (this.pulseAcc > 2.4) {
      this.pulseAcc = 0;
      const hx = left + Math.random() * (right - left);
      const hy = top + Math.random() * (bottom - top);
      this.pulses.push({
        x: hx,
        y: hy,
        r: 8,
        maxR: 70 + Math.random() * 50,
        life: 1.1,
        color: Math.random() < 0.5 ? NEON_HEX.cyan : NEON_HEX.magenta,
      });
    }
    for (let i = this.pulses.length - 1; i >= 0; i -= 1) {
      const p = this.pulses[i];
      p.life -= dt;
      p.r += (p.maxR - p.r) * Math.min(1, dt * 2.2);
      if (p.life <= 0) {
        this.pulses.splice(i, 1);
      }
    }

    const pulse = 0.55 + Math.sin(this.t * 1.6) * 0.2;
    this.border.setStrokeStyle(2, NEON_HEX.cyan, 0.55 + pulse * 0.25);
    this.inner.setStrokeStyle(1, NEON_HEX.cyan, 0.12 + pulse * 0.12);

    this.redraw();
  }

  destroy(): void {
    this.floor.destroy();
    this.playFloor.destroy();
    this.gfx.destroy();
    this.border.destroy();
    this.inner.destroy();
  }

  private redraw(): void {
    const g = this.gfx;
    const inset = this.inset;
    const w = this.worldW;
    const h = this.worldH;
    g.clear();

    for (const orb of this.orbs) {
      const a = 0.035 + Math.sin(orb.phase) * 0.015;
      g.fillStyle(orb.color, a);
      g.fillCircle(orb.x, orb.y, orb.r);
      g.fillStyle(orb.color, a * 0.55);
      g.fillCircle(orb.x, orb.y, orb.r * 0.55);
    }

    const step = 56;
    const shift = this.gridShift;
    const pulse = 0.18 + Math.sin(this.t * 1.2) * 0.06;
    g.lineStyle(1, NEON_HEX.cyan, pulse);
    for (let x = inset - step + shift; x <= w - inset; x += step) {
      if (x < inset) continue;
      g.lineBetween(x, inset, x, h - inset);
    }
    for (let y = inset - step + shift * 0.65; y <= h - inset; y += step) {
      if (y < inset) continue;
      g.lineBetween(inset, y, w - inset, y);
    }

    g.lineStyle(1, NEON_HEX.magenta, pulse * 0.45);
    for (let x = inset - step + shift; x <= w - inset; x += step * 4) {
      if (x < inset) continue;
      g.lineBetween(x, inset, x, h - inset);
    }

    // Vertical code-rain streaks
    for (const s of this.streaks) {
      g.lineStyle(1, s.color, s.alpha);
      g.lineBetween(s.x, s.y - s.len, s.x, s.y);
      g.fillStyle(s.color, s.alpha * 1.4);
      g.fillRect(s.x - 1, s.y - 1, 2, 2);
    }

    // Circuit hubs
    for (const hub of this.hubs) {
      const a = 0.15 + Math.sin(hub.phase) * 0.12;
      g.fillStyle(NEON_HEX.cyan, a);
      g.fillRect(hub.x - 2, hub.y - 2, 4, 4);
      g.lineStyle(1, NEON_HEX.lime, a * 0.8);
      g.strokeCircle(hub.x, hub.y, 6 + Math.sin(hub.phase) * 2);
    }

    // Ambient expanding rings
    for (const p of this.pulses) {
      const a = Math.max(0, p.life) * 0.22;
      g.lineStyle(1.5, p.color, a);
      g.strokeCircle(p.x, p.y, p.r);
    }

    // Dual scan sweeps
    const scanAlpha = 0.1 + Math.sin(this.t * 3) * 0.04;
    g.lineStyle(2, NEON_HEX.cyan, scanAlpha);
    g.lineBetween(inset, this.scanY, w - inset, this.scanY);
    g.lineStyle(8, NEON_HEX.cyan, scanAlpha * 0.25);
    g.lineBetween(inset, this.scanY, w - inset, this.scanY);
    g.lineStyle(2, NEON_HEX.magenta, scanAlpha * 0.7);
    g.lineBetween(this.scanX, inset, this.scanX, h - inset);

    for (const m of this.motes) {
      const twinkle = 0.35 + Math.sin(m.phase) * 0.35;
      g.fillStyle(m.color, twinkle);
      g.fillRect(m.x - m.size / 2, m.y - m.size / 2, m.size, m.size);
    }

    const tick = 18;
    const cornerA = 0.35 + Math.sin(this.t * 2.2) * 0.2;
    g.lineStyle(2, NEON_HEX.lime, cornerA);
    const corners: Array<[number, number, number, number, number, number]> = [
      [inset, inset, inset + tick, inset, inset, inset + tick],
      [w - inset, inset, w - inset - tick, inset, w - inset, inset + tick],
      [inset, h - inset, inset + tick, h - inset, inset, h - inset - tick],
      [w - inset, h - inset, w - inset - tick, h - inset, w - inset, h - inset - tick],
    ];
    for (const [x, y, x1, y1, x2, y2] of corners) {
      g.lineBetween(x, y, x1, y1);
      g.lineBetween(x, y, x2, y2);
    }
  }
}
