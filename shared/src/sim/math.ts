/** Shared math helpers for multiplayer simulation (no Phaser / DOM). */

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function hypot(x: number, y: number): number {
  return Math.hypot(x, y);
}

export function normalize(x: number, y: number): { x: number; y: number } {
  const len = Math.hypot(x, y);
  if (len < 1e-6) {
    return { x: 0, y: 0 };
  }
  return { x: x / len, y: y / len };
}

/** Shortest-path angle lerp in radians. */
export function lerpAngle(from: number, to: number, t: number): number {
  let delta = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (delta < -Math.PI) {
    delta += Math.PI * 2;
  }
  return from + delta * t;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function quantize(value: number, step = 0.25): number {
  return Math.round(value / step) * step;
}
