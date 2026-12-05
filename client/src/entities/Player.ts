/**
 * Player — booth avatar rectangle with facing angle (D-017).
 */
import Phaser from 'phaser';
import { PLAYER } from '../config/constants';

export class Player {
  readonly body: Phaser.GameObjects.Rectangle;
  /** Tip marker so facing direction is readable. */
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
    this.body = scene.add.rectangle(x, y, PLAYER.size, PLAYER.size, PLAYER.color);
    scene.physics.add.existing(this.body);
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setCollideWorldBounds(true);
    physicsBody.setAllowGravity(false);

    this.nose = scene.add.rectangle(x + PLAYER.size * 0.55, y, 12, 12, 0xfff566);
  }

  setVelocity(vx: number, vy: number): void {
    const physicsBody = this.body.body as Phaser.Physics.Arcade.Body;
    physicsBody.setVelocity(vx, vy);
  }

  setFacing(fx: number, fy: number): void {
    const len = Math.hypot(fx, fy);
    if (len === 0) {
      return;
    }
    this.facingX = fx / len;
    this.facingY = fy / len;
    this.body.setRotation(Math.atan2(this.facingY, this.facingX));
    this.syncNose();
  }

  syncNose(): void {
    const tip = PLAYER.size * 0.55;
    this.nose.setPosition(this.body.x + this.facingX * tip, this.body.y + this.facingY * tip);
  }

  get x(): number {
    return this.body.x;
  }

  get y(): number {
    return this.body.y;
  }

  destroy(): void {
    this.nose.destroy();
    this.body.destroy();
  }
}
