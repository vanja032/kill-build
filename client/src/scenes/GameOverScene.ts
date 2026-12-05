/**
 * GameOverScene — DEADLINE SAVED / BUILD FAILED (MVP-4; submit in MVP-6).
 * Opaque full-screen so result text never bleeds over Menu.
 */
import Phaser from 'phaser';
import type { RunResult } from './GameScene';

export class GameOverScene extends Phaser.Scene {
  private result: RunResult | undefined;

  constructor() {
    super('GameOver');
  }

  init(data: RunResult): void {
    this.result =
      data && typeof data.score === 'number'
        ? data
        : (this.registry.get('runResult') as RunResult | undefined);
  }

  create(): void {
    const { width, height } = this.scale;

    // Stop siblings so KILL//BUILD (Menu) cannot show through.
    this.scene.stop('Menu');
    this.scene.stop('Game');
    this.cameras.main.setBackgroundColor('#0b0f14');
    this.add.rectangle(width / 2, height / 2, width, height, 0x0b0f14);

    const saved = this.result?.saved === true;
    const title = saved ? 'DEADLINE SAVED' : 'BUILD FAILED';
    const titleColor = saved ? '#7ee787' : '#e5534b';

    this.add
      .text(width / 2, height * 0.22, title, {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '40px',
        color: titleColor,
      })
      .setOrigin(0.5);

    const kills = this.result?.kills ?? 0;
    const score = this.result?.score ?? 0;
    const timeLeft = Math.ceil(this.result?.timeLeft ?? 0);

    this.add
      .text(
        width / 2,
        height * 0.4,
        `Kills ${kills}\nScore ${score}\nTime left ${timeLeft}s`,
        {
          fontFamily: 'Segoe UI, sans-serif',
          fontSize: '22px',
          color: '#c9d1d9',
          align: 'center',
          lineSpacing: 8,
        },
      )
      .setOrigin(0.5);

    const again = this.add
      .text(width / 2, height * 0.62, 'PLAY AGAIN', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '26px',
        color: '#0b0f14',
        backgroundColor: '#7ee787',
        padding: { x: 22, y: 14 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    again.on('pointerdown', () => {
      this.scene.start('Game');
    });

    const menu = this.add
      .text(width / 2, height * 0.76, 'MENU', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '20px',
        color: '#0b0f14',
        backgroundColor: '#9aa7b5',
        padding: { x: 16, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    menu.on('pointerdown', () => {
      this.scene.stop('GameOver');
      this.scene.start('Menu');
    });
  }
}
