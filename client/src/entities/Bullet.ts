/**
 * Bullet — animated player (and drone) projectile.
 * Art: 8-frame loop in /assets/sprites/projectiles/bullet/ (16×16, points right).
 */
import Phaser from 'phaser';
import { playBullet } from '../audio/GameAudio';
import { ASSETS } from '../config/assets';

export const BULLET_ANIM = 'projectile-bullet-fly';

export const BULLET = {
  /** On-screen size. Source frames are 16×16. */
  display: 22,
  frameCount: ASSETS.sprites.bulletFrames.length,
  /** Tight hitbox so the glow does not count as a hit. */
  hitWidth: 14,
  hitHeight: 10,
  speed: 780,
  /** Frames per second for the glow loop. */
  frameRate: 16,
  frames: ASSETS.sprites.bulletFrames,
} as const;

export function bulletFrameKey(index: number): string {
  return `projectile-bullet-${index}`;
}

export class Bullet {
  readonly body: Phaser.GameObjects.Sprite;
  damage: number;
  pierceLeft: number;
  private readonly hitTargets = new WeakSet<object>();

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    damage: number,
    pierceLeft = 0,
  ) {
    this.damage = damage;
    this.pierceLeft = pierceLeft;
    this.body = scene.add.sprite(x, y, bulletFrameKey(1));
    this.body.setScale(BULLET.display / 16);
    this.body.setDepth(6);
    this.body.play(BULLET_ANIM);
    playBullet(scene);
    scene.physics.add.existing(this.body);
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setAllowGravity(false);
    physicsBody.setBounce(0, 0);
    physicsBody.setSize(BULLET.hitWidth, BULLET.hitHeight, true);
    physicsBody.reset(x, y);
  }

  alreadyHit(target: object): boolean {
    return this.hitTargets.has(target);
  }

  markHit(target: object): void {
    this.hitTargets.add(target);
  }

  setVelocity(vx: number, vy: number): void {
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setVelocity(vx, vy);
    this.body.setRotation(Math.atan2(vy, vx));
  }

  destroy(): void {
    this.body.destroy();
  }
}
