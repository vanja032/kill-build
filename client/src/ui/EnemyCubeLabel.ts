/**
 * Text inside enemy cubes by size: ; → Bug → Task.
 */
import Phaser from 'phaser';
import { FONTS, NEON } from '../config/theme';

/** Tiny cubes only (Critical Bug). */
const SMALL_MAX = 24;
/** Mid cubes (Bug, Client Request … Scope Creep). */
const MEDIUM_MAX = 46;

export function enemyLabelForSize(size: number): { text: string; fontSize: number } {
  if (size <= SMALL_MAX) {
    return { text: ';', fontSize: 11 };
  }
  if (size <= MEDIUM_MAX) {
    return { text: 'Bug', fontSize: Math.max(9, Math.min(12, Math.round(size * 0.3))) };
  }
  return { text: 'Task', fontSize: Math.max(11, Math.min(16, Math.round(size * 0.26))) };
}

export class EnemyCubeLabel {
  private readonly label: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, size: number) {
    const spec = enemyLabelForSize(size);
    this.label = scene.add
      .text(0, 0, spec.text, {
        fontFamily: FONTS.mono,
        fontSize: `${spec.fontSize}px`,
        color: NEON.bg,
        align: 'center',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(7)
      .setResolution(2);
    this.label.setStroke(NEON.ink, size <= SMALL_MAX ? 2 : 3);
  }

  /** Keep centered on the cube; refresh glyph when Memory Leak grows. */
  sync(x: number, y: number, size?: number): void {
    this.label.setPosition(x, y);
    if (typeof size === 'number' && size > 0) {
      const spec = enemyLabelForSize(size);
      if (this.label.text !== spec.text) {
        this.label.setText(spec.text);
      }
      this.label.setFontSize(spec.fontSize);
      this.label.setStroke(NEON.ink, size <= SMALL_MAX ? 2 : 3);
    }
  }

  destroy(): void {
    this.label.destroy();
  }
}
