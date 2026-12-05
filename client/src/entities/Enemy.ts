/**
 * Shared enemy contract — colored cubes for mobile performance.
 */
import type Phaser from 'phaser';
import type { EnemyType } from '@kill-build/shared';

export interface Enemy {
  readonly kind: EnemyType;
  readonly body: Phaser.GameObjects.Rectangle;
  readonly maxHp: number;
  hp: number;
  readonly speed: number;
  readonly damage: number;
  readonly x: number;
  readonly y: number;
  setVelocity(vx: number, vy: number): void;
  chase(targetX: number, targetY: number): void;
  syncHealthBar(): void;
  /** Optional per-frame behavior (Memory Leak growth, etc.). */
  tick?(deltaMs: number, playerX: number, playerY: number): void;
  destroy(): void;
}
