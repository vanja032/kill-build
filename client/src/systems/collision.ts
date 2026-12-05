/**
 * Collision helpers for bullet hits and contact damage (MVP-3).
 */

export interface Damageable {
  hp: number;
  body: { x: number; y: number; active: boolean };
  destroy(): void;
}

export interface BulletLike {
  damage: number;
  pierceLeft: number;
  body: { x: number; y: number; active: boolean };
  destroy(): void;
}

export interface BulletHitResult {
  killed: boolean;
  bulletGone: boolean;
}

export interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Apply one bullet hit. Mutates target.hp and bullet.pierceLeft.
 * Destroys target/bullet when appropriate.
 */
export function applyBulletHit(
  bullet: BulletLike,
  target: Damageable,
): BulletHitResult {
  target.hp -= bullet.damage;

  const killed = target.hp <= 0;
  if (killed) {
    target.destroy();
  }

  let bulletGone: boolean;
  if (bullet.pierceLeft > 0) {
    bullet.pierceLeft -= 1;
    bulletGone = false;
  } else {
    bulletGone = true;
    bullet.destroy();
  }

  return { killed, bulletGone };
}

export function applyContactHit(
  playerHp: number,
  damage: number,
): { hp: number; dead: boolean } {
  const hp = Math.max(0, playerHp - damage);
  return { hp, dead: hp <= 0 };
}

/** Draft i-frame gate so contact does not melt HP in one overlap frame. */
export class ContactCooldown {
  private lastHitAt = -Infinity;

  tryHit(nowMs: number, cooldownMs = 500): boolean {
    if (nowMs - this.lastHitAt < cooldownMs) {
      return false;
    }
    this.lastHitAt = nowMs;
    return true;
  }
}

export function isOutOfBounds(x: number, y: number, bounds: Bounds): boolean {
  return x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom;
}
