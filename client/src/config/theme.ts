/**
 * Neon bit UI tokens — shared palette + Phaser text helpers.
 */
import type Phaser from 'phaser';
import { textStyle } from './display';

/** Hex strings for Phaser Text / DOM. */
export const NEON = {
  bg: '#05060a',
  panel: '#0a1020',
  arena: '#0c1220',
  ink: '#e8f7ff',
  muted: '#6b7a99',
  cyan: '#00f0ff',
  magenta: '#ff2bd6',
  lime: '#39ff14',
  yellow: '#ffe566',
  hot: '#ff3366',
  violet: '#b44dff',
  orange: '#ff9f1c',
  track: '#12182a',
} as const;

/** Phaser fill/stroke ints. */
export const NEON_HEX = {
  bg: 0x05060a,
  panel: 0x0a1020,
  arena: 0x0c1220,
  ink: 0xe8f7ff,
  muted: 0x6b7a99,
  cyan: 0x00f0ff,
  magenta: 0xff2bd6,
  lime: 0x39ff14,
  yellow: 0xffe566,
  hot: 0xff3366,
  violet: 0xb44dff,
  orange: 0xff9f1c,
  track: 0x12182a,
  grid: 0x142038,
} as const;

export const FONTS = {
  /** Titles / HUD labels — chunky bit look. */
  pixel: '"Press Start 2P", monospace',
  /** Body / stats — readable mono. */
  mono: '"Share Tech Mono", "Courier New", monospace',
} as const;

export type NeonGlow = 'cyan' | 'magenta' | 'lime' | 'hot' | 'violet' | 'yellow' | 'ink';

const GLOW: Record<NeonGlow, string> = {
  cyan: NEON.cyan,
  magenta: NEON.magenta,
  lime: NEON.lime,
  hot: NEON.hot,
  violet: NEON.violet,
  yellow: NEON.yellow,
  ink: NEON.ink,
};

/** Pixel title / label with neon stroke + soft glow shadow. */
export function neonPixel(
  style: Phaser.Types.GameObjects.Text.TextStyle,
  glow: NeonGlow = 'cyan',
): Phaser.Types.GameObjects.Text.TextStyle {
  const g = GLOW[glow];
  const { fontFamily: _ignored, ...rest } = style;
  return textStyle({
    color: NEON.ink,
    stroke: g,
    strokeThickness: 1,
    shadow: {
      offsetX: 0,
      offsetY: 0,
      color: g,
      blur: 10,
      stroke: true,
      fill: true,
    },
    ...rest,
    fontFamily: FONTS.pixel,
  });
}

/** Readable mono body text (optional light glow). */
export function neonMono(
  style: Phaser.Types.GameObjects.Text.TextStyle,
  glow?: NeonGlow,
): Phaser.Types.GameObjects.Text.TextStyle {
  const g = glow ? GLOW[glow] : undefined;
  const { fontFamily: _ignored, ...rest } = style;
  return textStyle({
    color: NEON.muted,
    ...(g
      ? {
          shadow: {
            offsetX: 0,
            offsetY: 0,
            color: g,
            blur: 6,
            stroke: false,
            fill: true,
          },
        }
      : {}),
    ...rest,
    fontFamily: FONTS.mono,
  });
}

/**
 * Game Over backdrop — only a semi-transparent outcome grid (green win / red fail).
 */
export function paintOutcomeGrid(
  scene: Phaser.Scene,
  kind: 'success' | 'fail',
  opts?: { gridStep?: number },
): Phaser.GameObjects.Container {
  const { width, height } = scene.scale;
  const step = opts?.gridStep ?? 36;
  const color = kind === 'success' ? NEON_HEX.lime : NEON_HEX.hot;

  const parts: Phaser.GameObjects.GameObject[] = [];
  parts.push(scene.add.rectangle(width / 2, height / 2, width, height, NEON_HEX.bg));

  // Soft wash so the grid reads as tinted, not only strokes.
  parts.push(scene.add.rectangle(width / 2, height / 2, width, height, color, 0.035));

  const g = scene.add.graphics();
  g.lineStyle(1, color, 0.14);
  for (let x = 0; x <= width; x += step) {
    g.lineBetween(x, 0, x, height);
  }
  for (let y = 0; y <= height; y += step) {
    g.lineBetween(0, y, width, y);
  }
  parts.push(g);

  const root = scene.add.container(0, 0, parts);
  root.setScrollFactor(0).setDepth(-10);
  return root;
}

/**
 * Draw a subtle bit-grid + neon frame behind a scene.
 * Returns a container so callers can destroy/depth it.
 */
export function paintNeonBackdrop(
  scene: Phaser.Scene,
  opts?: { gridStep?: number; framePad?: number; frameColor?: number },
): Phaser.GameObjects.Container {
  const { width, height } = scene.scale;
  const step = opts?.gridStep ?? 40;
  // Flush to viewport edges — only a thin neon stroke, no letterbox inset.
  const pad = opts?.framePad ?? 2;
  const frameColor = opts?.frameColor ?? NEON_HEX.cyan;

  const parts: Phaser.GameObjects.GameObject[] = [];
  const bg = scene.add.rectangle(width / 2, height / 2, width, height, NEON_HEX.bg);
  parts.push(bg);

  const g = scene.add.graphics();
  g.lineStyle(1, NEON_HEX.grid, 0.35);
  for (let x = 0; x <= width; x += step) {
    g.lineBetween(x, 0, x, height);
  }
  for (let y = 0; y <= height; y += step) {
    g.lineBetween(0, y, width, y);
  }
  parts.push(g);

  // Edge-flush neon chrome (no heavy double inset).
  const outer = scene.add
    .rectangle(width / 2, height / 2, width - pad * 2, height - pad * 2, NEON_HEX.bg, 0)
    .setStrokeStyle(2, frameColor, 0.9);
  parts.push(outer);

  const tick = 14;
  const corners = [
    [pad + 1, pad + 1],
    [width - pad - 1, pad + 1],
    [pad + 1, height - pad - 1],
    [width - pad - 1, height - pad - 1],
  ] as const;
  const ticks = scene.add.graphics();
  ticks.lineStyle(2, NEON_HEX.magenta, 0.85);
  for (const [cx, cy] of corners) {
    const sx = cx < width / 2 ? 1 : -1;
    const sy = cy < height / 2 ? 1 : -1;
    ticks.lineBetween(cx, cy, cx + tick * sx, cy);
    ticks.lineBetween(cx, cy, cx, cy + tick * sy);
  }
  parts.push(ticks);

  const root = scene.add.container(0, 0, parts);
  root.setScrollFactor(0).setDepth(-10);
  return root;
}
