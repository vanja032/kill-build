/**
 * Local CO-OP movement prediction.
 *
 * - While moving: trust local integration; correct only on large error.
 * - On release: freeze world xy — do not park onto lagged auth (that yanked
 *   the camera and made enemies look like they jumped to older spots).
 */
import {
  MP_CONFIG,
  MP_MOTION_TUNING,
  hypot,
  integratePlayerMotion,
  type MotionState,
} from '@kill-build/shared';

const HARD_SNAP_PX = 140;
const RESPAWN_LOCK_MS = 300;

export class LocalPlayerPredictor {
  private state: MotionState = { x: 0, y: 0, vx: 0, vy: 0 };
  private ready = false;
  private dead = false;
  private lockAuthUntilMs = 0;
  private holdingMove = false;
  aimX = 1;
  aimY = 0;
  hp = 5;
  kills = 0;
  flags = 0;
  moveSpeed = 262;
  correctionCount = 0;

  reset(): void {
    this.ready = false;
    this.dead = false;
    this.lockAuthUntilMs = 0;
    this.holdingMove = false;
    this.moveSpeed = 262;
    this.state = { x: 0, y: 0, vx: 0, vy: 0 };
  }

  get isReady(): boolean {
    return this.ready;
  }

  get isDead(): boolean {
    return this.dead;
  }

  hardResync(p: {
    x: number;
    y: number;
    vx?: number;
    vy?: number;
    aimX?: number;
    aimY?: number;
    hp?: number;
    kills?: number;
    flags?: number;
  }): void {
    this.state = {
      x: p.x,
      y: p.y,
      vx: p.vx ?? 0,
      vy: p.vy ?? 0,
    };
    if (typeof p.aimX === 'number' && typeof p.aimY === 'number') {
      if (p.aimX !== 0 || p.aimY !== 0) {
        this.aimX = p.aimX;
        this.aimY = p.aimY;
      }
    }
    if (typeof p.hp === 'number') {
      this.hp = p.hp;
    }
    if (typeof p.kills === 'number') {
      this.kills = p.kills;
    }
    this.flags = typeof p.flags === 'number' ? p.flags : this.flags & ~2;
    this.dead = (this.flags & 2) !== 0;
    this.ready = true;
    this.holdingMove = false;
    if (!this.dead) {
      this.lockAuthUntilMs = performance.now() + RESPAWN_LOCK_MS;
    }
  }

  syncFromServer(p: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    aimX: number;
    aimY: number;
    hp: number;
    kills: number;
    flags: number;
    moveSpeed?: number;
  }): void {
    const authDead = (p.flags & 2) !== 0;
    if (!this.dead && authDead) {
      return;
    }

    const wasDead = this.dead;
    this.dead = authDead;
    this.hp = p.hp;
    this.kills = p.kills;
    this.flags = p.flags;
    if (typeof p.moveSpeed === 'number' && p.moveSpeed > 0) {
      this.moveSpeed = p.moveSpeed;
    }

    if (this.dead && !wasDead) {
      this.state = { x: p.x, y: p.y, vx: 0, vy: 0 };
      this.aimX = p.aimX;
      this.aimY = p.aimY;
      this.ready = true;
      this.lockAuthUntilMs = 0;
      this.holdingMove = false;
      return;
    }
    if (this.dead) {
      this.ready = true;
      return;
    }

    if (!this.ready || wasDead || performance.now() < this.lockAuthUntilMs) {
      this.state = { x: p.x, y: p.y, vx: 0, vy: 0 };
      this.aimX = p.aimX;
      this.aimY = p.aimY;
      this.ready = true;
      this.holdingMove = false;
      if (wasDead) {
        this.lockAuthUntilMs = performance.now() + RESPAWN_LOCK_MS;
      }
      return;
    }

    const errX = p.x - this.state.x;
    const errY = p.y - this.state.y;
    const err = hypot(errX, errY);

    if (!this.holdingMove) {
      // Frozen at release pose — only accept true teleports while idle.
      if (err >= HARD_SNAP_PX) {
        this.state = { x: p.x, y: p.y, vx: 0, vy: 0 };
        this.correctionCount += 1;
      }
      return;
    }

    // Moving: prediction owns the pose. Soft blends toward lagged auth looked
    // like rewinding to a previous spot when direction/RTT changed. Only teleport
    // on extreme desync.
    if (err >= HARD_SNAP_PX) {
      this.state = { x: p.x, y: p.y, vx: p.vx, vy: p.vy };
      this.correctionCount += 1;
    }
  }

  setAim(aimX: number, aimY: number): void {
    if (aimX === 0 && aimY === 0) {
      return;
    }
    this.aimX = aimX;
    this.aimY = aimY;
  }

  step(moveX: number, moveY: number, dtMs: number): void {
    if (!this.ready || this.dead) {
      return;
    }
    const holding = hypot(moveX, moveY) > 0.05;
    this.holdingMove = holding;

    if (!holding) {
      this.state.vx = 0;
      this.state.vy = 0;
      return;
    }

    this.state = integratePlayerMotion(this.state, moveX, moveY, Math.max(0, dtMs) / 1000, {
      ...MP_MOTION_TUNING,
      worldWidth: MP_CONFIG.worldWidth,
      worldHeight: MP_CONFIG.worldHeight,
      moveSpeed: this.moveSpeed,
    });
  }

  snapshot(): {
    x: number;
    y: number;
    vx: number;
    vy: number;
    aimX: number;
    aimY: number;
    hp: number;
    kills: number;
    flags: number;
  } {
    return {
      x: this.state.x,
      y: this.state.y,
      vx: this.state.vx,
      vy: this.state.vy,
      aimX: this.aimX,
      aimY: this.aimY,
      hp: this.hp,
      kills: this.kills,
      flags: this.flags,
    };
  }
}
