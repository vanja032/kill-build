/**
 * MenuScene — title and start CTA for the booth demo.
 */
import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const { width, height } = this.scale;

    // Opaque backdrop so no GameOver / Game text can show through.
    this.scene.stop('GameOver');
    this.scene.stop('Game');
    this.cameras.main.setBackgroundColor('#0b0f14');
    this.add.rectangle(width / 2, height / 2, width, height, 0x0b0f14);

    this.add
      .text(width / 2, height * 0.28, 'KILL//BUILD', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '48px',
        color: '#f2f5f8',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.38, 'Kill bugs. Build power. Ship or die.', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '18px',
        color: '#9aa7b5',
      })
      .setOrigin(0.5);

    const start = this.add
      .text(width / 2, height * 0.58, 'TAP / CLICK TO START', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '28px',
        color: '#0b0f14',
        backgroundColor: '#7ee787',
        padding: { x: 24, y: 16 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    start.on('pointerdown', () => {
      this.scene.start('Game');
    });
  }
}
