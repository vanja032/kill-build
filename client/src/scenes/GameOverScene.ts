/**
 * GameOverScene — neon result + save; always laid out for forced landscape.
 */
import Phaser from 'phaser';
import { submitRun } from '../api/client';
import { NEON, neonMono, neonPixel, paintNeonBackdrop } from '../config/theme';
import { ensureLandscape } from '../ui/forceLandscape';
import { readStoredNickname } from '../ui/NicknameInput';
import type { RunResult } from './GameScene';

export class GameOverScene extends Phaser.Scene {
  private result: RunResult | undefined;
  private statusText: Phaser.GameObjects.Text | undefined;
  private titleText: Phaser.GameObjects.Text | undefined;
  private statsLine: Phaser.GameObjects.Text | undefined;
  private saveBtn: Phaser.GameObjects.Text | undefined;
  private againBtn: Phaser.GameObjects.Text | undefined;
  private menuBtn: Phaser.GameObjects.Text | undefined;
  private backdrop: Phaser.GameObjects.Container | undefined;
  private submitting = false;
  private submitted = false;
  private nickname = '';

  constructor() {
    super('GameOver');
  }

  init(data: RunResult): void {
    this.result =
      data && typeof data.score === 'number'
        ? data
        : (this.registry.get('runResult') as RunResult | undefined);
    this.submitting = false;
    this.submitted = false;
  }

  create(): void {
    ensureLandscape(this.game);

    this.scene.stop('Menu');
    this.scene.stop('Game');
    this.scene.stop('Upgrade');
    this.cameras.main.setBackgroundColor(NEON.bg);

    this.nickname = this.resolveNickname();
    this.buildUi();
    this.layout();

    this.scale.on('resize', this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onResize, this);
      this.titleText = undefined;
      this.statsLine = undefined;
      this.statusText = undefined;
      this.saveBtn = undefined;
      this.againBtn = undefined;
      this.menuBtn = undefined;
      this.backdrop = undefined;
    });

    if (this.nickname.length >= 1) {
      void this.onSave(this.nickname);
    } else {
      this.setStatus('NO NICKNAME — RETURN TO MENU', NEON.hot);
    }
  }

  private onResize(gameSize: Phaser.Structs.Size): void {
    if (gameSize.width < 2 || gameSize.height < 2) {
      return;
    }
    this.cameras.main.setSize(gameSize.width, gameSize.height);
    this.layout();
  }

  private buildUi(): void {
    const saved = this.result?.saved === true;
    const title = saved ? 'DEADLINE SAVED' : 'BUILD FAILED';
    const titleColor = saved ? NEON.lime : NEON.hot;
    const glow = saved ? 'lime' : 'hot';
    const kills = this.result?.kills ?? 0;
    const score = Math.floor(this.result?.score ?? 0);
    const timeLeft = Math.max(0, Math.floor(this.result?.timeLeft ?? 0));

    this.titleText = this.add
      .text(0, 0, title, neonPixel({ fontSize: '22px', color: titleColor }, glow))
      .setOrigin(0.5);

    this.statsLine = this.add
      .text(
        0,
        0,
        `${this.nickname}\nKILLS ${kills}   SCORE ${score}   TIME LEFT ${timeLeft}S`,
        neonMono({
          fontSize: '18px',
          color: NEON.ink,
          align: 'center',
          lineSpacing: 8,
        }),
      )
      .setOrigin(0.5);

    this.statusText = this.add
      .text(0, 0, '', neonMono({ fontSize: '15px', color: NEON.muted }))
      .setOrigin(0.5);

    this.saveBtn = this.add
      .text(
        0,
        0,
        'SAVE RUN',
        neonPixel(
          {
            fontSize: '13px',
            color: NEON.bg,
            backgroundColor: NEON.cyan,
            padding: { x: 20, y: 12 },
          },
          'cyan',
        ),
      )
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    this.saveBtn.on('pointerdown', () => {
      void this.onSave(this.nickname);
    });

    this.againBtn = this.add
      .text(
        0,
        0,
        'PLAY AGAIN',
        neonPixel(
          {
            fontSize: '13px',
            color: NEON.bg,
            backgroundColor: NEON.lime,
            padding: { x: 16, y: 10 },
          },
          'lime',
        ),
      )
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    this.againBtn.on('pointerdown', () => {
      ensureLandscape(this.game);
      this.scene.stop('GameOver');
      this.scene.start('Game');
    });

    this.menuBtn = this.add
      .text(
        0,
        0,
        'MENU',
        neonPixel(
          {
            fontSize: '11px',
            color: NEON.cyan,
            backgroundColor: NEON.panel,
            padding: { x: 14, y: 8 },
          },
          'cyan',
        ),
      )
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    this.menuBtn.on('pointerdown', () => {
      ensureLandscape(this.game);
      this.scene.stop('GameOver');
      this.scene.start('Menu');
    });
  }

  private layout(): void {
    const { width, height } = this.scale;
    const saved = this.result?.saved === true;

    this.backdrop?.destroy(true);
    this.backdrop = paintNeonBackdrop(this, {
      frameColor: saved ? 0x39ff14 : 0xff3366,
      framePad: 2,
    });

    const titlePx = Math.max(14, Math.min(22, Math.floor(width / 28)));
    const bodyPx = Math.max(14, Math.min(18, Math.floor(width / 48)));
    this.titleText?.setStyle({ fontSize: `${titlePx}px` });
    this.statsLine?.setStyle({ fontSize: `${bodyPx}px` });

    this.titleText?.setPosition(width / 2, height * 0.16);
    this.statsLine?.setPosition(width / 2, height * 0.34);
    this.statusText?.setPosition(width / 2, height * 0.48);
    this.saveBtn?.setPosition(width / 2, height * 0.62);
    this.againBtn?.setPosition(width / 2, height * 0.76);
    this.menuBtn?.setPosition(width / 2, height * 0.88);
  }

  private resolveNickname(): string {
    const fromRegistry = this.registry.get('nickname');
    if (typeof fromRegistry === 'string' && fromRegistry.trim().length >= 1) {
      return fromRegistry.trim().slice(0, 16);
    }
    return readStoredNickname();
  }

  private async onSave(nickname: string): Promise<void> {
    if (this.submitting || this.submitted || !this.result) {
      return;
    }
    if (nickname.length < 1) {
      this.setStatus('NO NICKNAME — RETURN TO MENU', NEON.hot);
      return;
    }

    this.submitting = true;
    this.setStatus('SAVING…', NEON.muted);

    try {
      await submitRun({
        nickname,
        score: Math.max(0, Math.floor(this.result.score)),
        kills: Math.max(0, Math.floor(this.result.kills)),
        timeLeft: Math.max(0, Math.min(120, Math.floor(this.result.timeLeft))),
        saved: this.result.saved === true,
      });
      this.submitted = true;
      this.setStatus(`SAVED AS ${nickname}`, NEON.lime);
    } catch (err) {
      this.submitting = false;
      const message = err instanceof Error ? err.message : 'Save failed';
      this.setStatus(message.toUpperCase(), NEON.hot);
    }
  }

  private setStatus(text: string, color: string): void {
    if (!this.sys.isActive() || !this.statusText?.active) {
      return;
    }
    this.statusText.setText(text).setColor(color);
  }
}
