/**
 * EnemyHealthBar — small HP bar that rides above an enemy body.
 */
import Phaser from 'phaser';

const BAR_HEIGHT = 4;
const GAP_ABOVE = 6;

export class EnemyHealthBar {
  private readonly bg: Phaser.GameObjects.Rectangle;
  private readonly fill: Phaser.GameObjects.Rectangle;
  private readonly width: number;
  private readonly offsetY: number;

  constructor(scene: Phaser.Scene, enemySize: number) {
    this.width = Math.max(18, Math.round(enemySize * 0.9));
    this.offsetY = enemySize / 2 + GAP_ABOVE;

    this.bg = scene.add.rectangle(0, 0, this.width, BAR_HEIGHT, 0x12182a);
    this.bg.setOrigin(0.5, 0.5).setDepth(5).setStrokeStyle(1, 0x00f0ff, 0.5);

    this.fill = scene.add.rectangle(0, 0, this.width, BAR_HEIGHT, 0x39ff14);
    this.fill.setOrigin(0, 0.5).setDepth(6);
  }

  /**
   * Reposition over the enemy and refresh fill from current / max HP.
   */
  sync(x: number, y: number, hp: number, maxHp: number): void {
    const barY = y - this.offsetY;
    this.bg.setPosition(x, barY);

    const ratio = maxHp > 0 ? Phaser.Math.Clamp(hp / maxHp, 0, 1) : 0;
    this.fill.width = this.width * ratio;
    this.fill.setPosition(x - this.width / 2, barY);

    // Low HP reads as danger; mid stays green-ish booth accent.
    this.fill.setFillStyle(ratio <= 0.35 ? 0xff3366 : 0x39ff14);
  }

  destroy(): void {
    this.bg.destroy();
    this.fill.destroy();
  }
}
