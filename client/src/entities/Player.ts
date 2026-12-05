/**
 * Player — booth avatar; hull + nose share one physics root so aim never
 * desyncs from the cube while the camera follows.
 */
import Phaser from 'phaser';
import { PLAYER } from '../config/constants';

export class Player {
  /**
   * Physics + camera follow target. Visuals are children so they move in lockstep
   * (separate GOs synced in update() jitter against arcade/camera).
   */
  readonly body: Phaser.GameObjects.Container;
  private readonly hull: Phaser.GameObjects.Rectangle;
  private readonly nose: Phaser.GameObjects.Rectangle;
  moveSpeed: number;
  damage: number;
  hp: number;
  maxHp: number;
  facingX = 1;
  facingY = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.moveSpeed = PLAYER.moveSpeed;
    this.damage = PLAYER.damage;
    this.hp = PLAYER.maxHp;
    this.maxHp = PLAYER.maxHp;

    this.hull = scene.add.rectangle(0, 0, PLAYER.size, PLAYER.size, PLAYER.color);
    this.hull.setStrokeStyle(2, 0xe8f7ff, 0.9);

    // Local-space tip — moves with the container, no per-frame world re-anchor.
    this.nose = scene.add.rectangle(PLAYER.size * 0.55, 0, 16, 6, 0xff2bd6);
    this.nose.setStrokeStyle(1, 0xe8f7ff, 0.9);

    this.body = scene.add.container(x, y, [this.hull, this.nose]);
    this.body.setSize(PLAYER.size, PLAYER.size);
    this.body.setDepth(4);

    scene.physics.add.existing(this.body);
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    // Slightly tighter than the cube so enemies reach the visible rim before bump.
    const hit = PLAYER.size * 0.9;
    physicsBody.setSize(hit, hit);
    physicsBody.setOffset(-hit / 2, -hit / 2);
    physicsBody.setCollideWorldBounds(true);
    physicsBody.setBounce(0, 0);
    physicsBody.setDrag(0, 0);
    physicsBody.setMaxVelocity(this.moveSpeed, this.moveSpeed);
    physicsBody.setAllowGravity(false);
    // Enemies collide into the player instead of sliding underneath / through.
    physicsBody.setImmovable(true);
  }

  setVelocity(vx: number, vy: number): void {
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setMaxVelocity(this.moveSpeed, this.moveSpeed);
    physicsBody.setVelocity(vx, vy);
  }

  /**
   * Ice-like move: accelerate toward stick direction; when released, coast then stop.
   */
  applyMove(dirX: number, dirY: number, deltaMs: number): void {
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setMaxVelocity(this.moveSpeed, this.moveSpeed);
    const dt = Math.max(0, deltaMs) / 1000;
    const inputLen = Math.hypot(dirX, dirY);

    if (inputLen > 0.05) {
      const inv = 1 / inputLen;
      const targetVx = dirX * inv * this.moveSpeed;
      const targetVy = dirY * inv * this.moveSpeed;
      const blend = 1 - Math.exp(-PLAYER.accel * dt);
      physicsBody.velocity.x += (targetVx - physicsBody.velocity.x) * blend;
      physicsBody.velocity.y += (targetVy - physicsBody.velocity.y) * blend;
      return;
    }

    const damp = Math.exp(-PLAYER.friction * dt);
    physicsBody.velocity.x *= damp;
    physicsBody.velocity.y *= damp;
    if (Math.hypot(physicsBody.velocity.x, physicsBody.velocity.y) < 10) {
      physicsBody.setVelocity(0, 0);
    }
  }

  getVelocity(): { x: number; y: number } {
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    return { x: physicsBody.velocity.x, y: physicsBody.velocity.y };
  }

  setFacing(fx: number, fy: number): void {
    const len = Math.hypot(fx, fy);
    if (len === 0) {
      return;
    }
    this.facingX = fx / len;
    this.facingY = fy / len;
    this.syncNose();
  }

  syncNose(): void {
    const tip = PLAYER.size * 0.55;
    this.nose.setPosition(this.facingX * tip, this.facingY * tip);
    this.nose.setRotation(Math.atan2(this.facingY, this.facingX));
  }

  get x(): number {
    return this.body.x;
  }

  get y(): number {
    return this.body.y;
  }

  destroy(): void {
    this.body.destroy(true);
  }
}
