/**
 * Pure ice-like player motion (mirrors Solo Player.applyMove without Phaser).
 */
import { clamp, hypot, normalize } from './math.js';

export interface MotionState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface MotionTuning {
  moveSpeed: number;
  accel: number;
  friction: number;
  radius: number;
  worldWidth: number;
  worldHeight: number;
}

const DEFAULT_TUNING: MotionTuning = {
  moveSpeed: 262,
  accel: 9.5,
  friction: 2.6,
  radius: 18,
  worldWidth: 2400,
  worldHeight: 1400,
};

/**
 * CO-OP motion — near-direct. `instantStop` kills residual velocity so idle
 * auth samples stop drifting and the client does not rubber-walk alone.
 */
export const MP_MOTION_TUNING: Partial<MotionTuning> & { instantStop?: boolean } = {
  accel: 36,
  friction: 28,
  instantStop: true,
};

export function integratePlayerMotion(
  state: MotionState,
  moveX: number,
  moveY: number,
  dtSec: number,
  tuning: Partial<MotionTuning> & { instantStop?: boolean } = {},
): MotionState {
  const t = { ...DEFAULT_TUNING, ...tuning };
  const dt = Math.max(0, dtSec);
  let { x, y, vx, vy } = state;
  const input = normalize(moveX, moveY);
  const inputLen = hypot(input.x, input.y);

  if (inputLen > 0.05) {
    const targetVx = input.x * t.moveSpeed;
    const targetVy = input.y * t.moveSpeed;
    const blend = 1 - Math.exp(-t.accel * dt);
    vx += (targetVx - vx) * blend;
    vy += (targetVy - vy) * blend;
  } else if (tuning.instantStop) {
    vx = 0;
    vy = 0;
  } else {
    const damp = Math.exp(-t.friction * dt);
    vx *= damp;
    vy *= damp;
    if (hypot(vx, vy) < 10) {
      vx = 0;
      vy = 0;
    }
  }

  x += vx * dt;
  y += vy * dt;
  x = clamp(x, t.radius, t.worldWidth - t.radius);
  y = clamp(y, t.radius, t.worldHeight - t.radius);

  return { x, y, vx, vy };
}
