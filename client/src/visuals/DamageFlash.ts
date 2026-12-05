/**
 * DamageFlash — red edge vignette when the player takes a hit (camera-fixed).
 */
import Phaser from 'phaser';
import { NEON_HEX } from '../config/theme';

export class DamageFlash {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private intensity = 0;
  private viewW = 0;
  private viewH = 0;

  constructor(scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(40).setScrollFactor(0);
  }

  layout(viewW: number, viewH: number): void {
    this.viewW = viewW;
    this.viewH = viewH;
    this.redraw();
  }

  /** Pulse red edges; stacks slightly if hit again while fading. */
  pulse(strength = 0.72): void {
    this.intensity = Math.min(1, this.intensity + strength);
    this.redraw();
  }

  update(deltaMs: number): void {
    if (this.intensity <= 0) {
      return;
    }
    this.intensity = Math.max(0, this.intensity - deltaMs / 420);
    this.redraw();
  }

  destroy(): void {
    this.gfx.destroy();
  }

  private redraw(): void {
    const g = this.gfx;
    g.clear();
    if (this.intensity <= 0.01 || this.viewW < 2 || this.viewH < 2) {
      return;
    }

    const a = this.intensity;
    const w = this.viewW;
    const h = this.viewH;
    const edge = Math.max(28, Math.min(w, h) * 0.14);
    const color = NEON_HEX.hot;

    // Soft outer wash
    g.fillStyle(color, a * 0.18);
    g.fillRect(0, 0, w, h);

    // Stronger rim bands
    g.fillStyle(color, a * 0.55);
    g.fillRect(0, 0, w, edge * 0.55);
    g.fillRect(0, h - edge * 0.55, w, edge * 0.55);
    g.fillRect(0, 0, edge * 0.55, h);
    g.fillRect(w - edge * 0.55, 0, edge * 0.55, h);

    // Inner softer rim
    g.fillStyle(color, a * 0.28);
    g.fillRect(0, 0, w, edge);
    g.fillRect(0, h - edge, w, edge);
    g.fillRect(0, 0, edge, h);
    g.fillRect(w - edge, 0, edge, h);
  }
}
