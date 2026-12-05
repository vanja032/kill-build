/**
 * GameOverScene — DEADLINE SAVED / BUILD FAILED + nickname submit (MVP-6).
 */
import Phaser from 'phaser';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(): void {
    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2, 'GAME OVER (MVP-6)', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '32px',
        color: '#f2f5f8',
      })
      .setOrigin(0.5);
  }
}
