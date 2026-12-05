/**
 * GameScene — main arena placeholder until MVP-1 (movement) lands.
 */
import Phaser from 'phaser';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create(): void {
    const { width, height } = this.scale;

    this.add.rectangle(width / 2, height / 2, width - 40, height - 40, 0x15202b).setStrokeStyle(2, 0x2f81f7);

    this.add
      .text(width / 2, height / 2, 'ARENA READY\n(MVP-1: movement next)', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '28px',
        color: '#f2f5f8',
        align: 'center',
      })
      .setOrigin(0.5);

    const back = this.add
      .text(width / 2, height * 0.85, 'BACK TO MENU', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '22px',
        color: '#0b0f14',
        backgroundColor: '#9aa7b5',
        padding: { x: 18, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    back.on('pointerdown', () => {
      this.scene.start('Menu');
    });
  }
}
