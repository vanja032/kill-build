/**
 * UpgradeScene — pause pick of 1 of 3 product cards (MVP-5).
 */
import Phaser from 'phaser';

export class UpgradeScene extends Phaser.Scene {
  constructor() {
    super('Upgrade');
  }

  create(): void {
    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2, 'UPGRADE (MVP-5)', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '32px',
        color: '#f2f5f8',
      })
      .setOrigin(0.5);
  }
}
