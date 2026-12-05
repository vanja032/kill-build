/**
 * MenuScene — neon bit title + stats; nickname + Start as DOM form.
 * Layout adapts to short landscape phones (edge-to-edge Scale.RESIZE).
 */
import Phaser from 'phaser';
import { fetchStats } from '../api/client';
import { NEON, neonMono, neonPixel, paintNeonBackdrop } from '../config/theme';
import { FullscreenToggle } from '../ui/FullscreenToggle';
import { ensureLandscape, requestLandscapeLock } from '../ui/forceLandscape';
import { NicknameInput } from '../ui/NicknameInput';

export class MenuScene extends Phaser.Scene {
  private nickname: NicknameInput | undefined;
  private fullscreen: FullscreenToggle | undefined;
  private backdrop: Phaser.GameObjects.Container | undefined;
  private title: Phaser.GameObjects.Text | undefined;
  private tagline: Phaser.GameObjects.Text | undefined;
  private statsText: Phaser.GameObjects.Text | undefined;

  constructor() {
    super('Menu');
  }

  create(): void {
    ensureLandscape(this.game);

    this.scene.stop('GameOver');
    this.scene.stop('Game');
    this.scene.stop('Upgrade');
    this.cameras.main.setBackgroundColor(NEON.bg);

    // Scene instances are reused — clear stale GO refs from the last visit.
    this.resetDisplayRefs();
    this.layout();

    this.fullscreen = new FullscreenToggle(this.game);

    const existing = this.registry.get('nickname');
    this.nickname = new NicknameInput(undefined, {
      initial: typeof existing === 'string' ? existing : undefined,
      onStart: (nick) => {
        this.registry.set('nickname', nick);
        void requestLandscapeLock();
        this.teardownDom();
        this.scene.start('Game');
      },
    });

    this.scale.on('resize', this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onResize, this);
      this.teardownDom();
      this.resetDisplayRefs();
    });
  }

  private onResize(gameSize: Phaser.Structs.Size): void {
    if (gameSize.width < 2 || gameSize.height < 2) {
      return;
    }
    this.cameras.main.setSize(gameSize.width, gameSize.height);
    this.layout();
  }

  private layout(): void {
    const { width, height } = this.scale;
    this.backdrop?.destroy(true);
    this.backdrop = paintNeonBackdrop(this, { frameColor: 0x00f0ff, framePad: 2 });

    const titlePx = Math.max(18, Math.min(34, Math.floor(width / 16)));
    const tagPx = Math.max(14, Math.min(20, Math.floor(width / 42)));
    const statsPx = Math.max(13, Math.min(18, Math.floor(width / 48)));
    // Leave room for the DOM nickname form (~130px on short landscape).
    const formReserve = Math.min(150, Math.max(110, height * 0.34));
    const contentBottom = height - formReserve;

    if (!this.title) {
      this.title = this.add
        .text(0, 0, 'KILL//BUILD', neonPixel({ fontSize: `${titlePx}px`, color: NEON.cyan }, 'cyan'))
        .setOrigin(0.5);
      this.tagline = this.add
        .text(
          0,
          0,
          'Kill bugs. Build power. Ship or die.',
          neonMono({ fontSize: `${tagPx}px`, color: NEON.magenta }, 'magenta'),
        )
        .setOrigin(0.5);
      this.statsText = this.add
        .text(
          0,
          0,
          'LOADING BOOTH STATS…',
          neonMono({ fontSize: `${statsPx}px`, color: NEON.muted, align: 'center' }),
        )
        .setOrigin(0.5);
      void this.loadStats(this.statsText);
    } else {
      this.title.setStyle({ fontSize: `${titlePx}px` });
      this.tagline?.setStyle({ fontSize: `${tagPx}px` });
      this.statsText?.setStyle({ fontSize: `${statsPx}px` });
    }

    this.title.setPosition(width / 2, Math.min(height * 0.12, contentBottom * 0.22));
    this.tagline?.setPosition(width / 2, Math.min(height * 0.22, contentBottom * 0.42));
    this.statsText?.setPosition(width / 2, Math.min(height * 0.34, contentBottom * 0.68));
  }

  private teardownDom(): void {
    this.nickname?.destroy();
    this.nickname = undefined;
    this.fullscreen?.destroy();
    this.fullscreen = undefined;
  }

  private resetDisplayRefs(): void {
    this.backdrop = undefined;
    this.title = undefined;
    this.tagline = undefined;
    this.statsText = undefined;
  }

  private async loadStats(target: Phaser.GameObjects.Text): Promise<void> {
    try {
      const stats = await fetchStats();
      if (!this.sys.isActive() || !target.active) {
        return;
      }
      const high = stats.highScore
        ? `${stats.highScore.nickname} — ${stats.highScore.score}`
        : 'none yet';
      target.setText(`DEADLINES SAVED: ${stats.totalSaved}\nHIGH SCORE: ${high}`);
      target.setColor(NEON.ink);
    } catch {
      if (!this.sys.isActive() || !target.active) {
        return;
      }
      target.setText('STATS UNAVAILABLE');
      target.setColor(NEON.hot);
    }
  }
}
