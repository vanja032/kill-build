/**
 * display — HiDPI helpers so Phaser canvas text stays sharp (vs DOM booth UI).
 */
import type Phaser from 'phaser';

/** Cap DPR so Text canvases do not explode memory on 3× displays. */
export const TEXT_DPI = Math.min(
  typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
  3,
);

/**
 * Merge Phaser text style with HiDPI resolution.
 * Booth `/booth` is DOM — crisp by default; Phaser needs this explicitly.
 */
export function textStyle(
  style: Phaser.Types.GameObjects.Text.TextStyle,
): Phaser.Types.GameObjects.Text.TextStyle {
  return { resolution: TEXT_DPI, ...style };
}
