/**
 * ClientRequest — unpredictable heading changes.
 */
import Phaser from 'phaser';
import { EnemyCubeLabel } from '../ui/EnemyCubeLabel';
import { EnemyHealthBar } from '../ui/EnemyHealthBar';
import type { Enemy } from './Enemy';

export class ClientRequest implements Enemy {
  readonly kind = 'clientRequest' as const;
  readonly body: Phaser.GameObjects.Rectangle;
  readonly maxHp = 3;
  hp = 3;
  readonly speed = 170;
  readonly damage = 1;
  private heading: number;
  private untilSwitch = 0;
  private readonly healthBar: EnemyHealthBar;
  private readonly cubeLabel: EnemyCubeLabel;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.heading = Math.random() * Math.PI * 2;
    this.body = scene.add.rectangle(x, y, 26, 26, 0x22d3ee);
    this.body.setStrokeStyle(2, 0xecfeff, 0.9);
    scene.physics.add.existing(this.body);
    (this.body.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.healthBar = new EnemyHealthBar(scene, 26);
    this.cubeLabel = new EnemyCubeLabel(scene, 26);
    this.syncHealthBar();
  }

  get x(): number {
    return this.body.x;
  }

  get y(): number {
    return this.body.y;
  }

  setVelocity(vx: number, vy: number): void {
    (this.body.body as Phaser.Physics.Arcade.Body).setVelocity(vx, vy);
  }

  chase(targetX: number, targetY: number): void {
    // Blend chase with erratic heading.
    const toPlayer = Phaser.Math.Angle.Between(this.body.x, this.body.y, targetX, targetY);
    const blended = Phaser.Math.Angle.RotateTo(this.heading, toPlayer, 0.35);
    this.setVelocity(Math.cos(blended) * this.speed, Math.sin(blended) * this.speed);
  }

  tick(deltaMs: number): void {
    this.untilSwitch -= deltaMs;
    if (this.untilSwitch > 0) {
      return;
    }
    this.untilSwitch = 280 + Math.random() * 520;
    this.heading += (Math.random() - 0.5) * 2.4;
  }

  syncHealthBar(): void {
    this.healthBar.sync(this.body.x, this.body.y, this.hp, this.maxHp);
    this.cubeLabel.sync(this.body.x, this.body.y, 26);
  }

  destroy(): void {
    this.cubeLabel.destroy();
    this.healthBar.destroy();
    this.body.destroy();
  }
}
