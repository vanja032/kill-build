/**
 * MenuScene — neon bit title + stats; nickname + Start as DOM form.
 * Layout adapts to short landscape phones (edge-to-edge Scale.RESIZE).
 */
import Phaser from 'phaser';
import { fetchStats } from '../api/client';
import { NEON, paintNeonBackdrop } from '../config/theme';
import { getGameHost } from '../ui/domHost';
import { FullscreenToggle } from '../ui/FullscreenToggle';
import { ensureLandscape, requestLandscapeLock } from '../ui/forceLandscape';
import { NicknameInput } from '../ui/NicknameInput';

export class MenuScene extends Phaser.Scene {
  private nickname: NicknameInput | undefined;
  private fullscreen: FullscreenToggle | undefined;
  private backdrop: Phaser.GameObjects.Container | undefined;
  private chrome: HTMLElement | undefined;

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
    this.backdrop?.destroy(true);
    this.backdrop = paintNeonBackdrop(this, { frameColor: 0x00f0ff, framePad: 2 });

    if (!this.chrome) {
      const root = document.createElement('div');
      root.className = 'kb-menu';
      root.innerHTML = `
        <h1>KILL//BUILD</h1>
        <p class="tag">Kill bugs. Build power. Ship or die.</p>
        <p class="stats">LOADING BOOTH STATS…</p>
      `;
      const stats = root.querySelector('.stats');
      if (stats instanceof HTMLElement) {
        void this.loadStats(stats);
      }
      this.chrome = root;
      getGameHost().appendChild(root);
    }
  }

  private teardownDom(): void {
    this.nickname?.destroy();
    this.nickname = undefined;
    this.fullscreen?.destroy();
    this.fullscreen = undefined;
    this.chrome?.remove();
    this.chrome = undefined;
  }

  private resetDisplayRefs(): void {
    this.backdrop = undefined;
    this.chrome = undefined;
  }

  private async loadStats(target: HTMLElement): Promise<void> {
    try {
      const stats = await fetchStats();
      if (!this.sys.isActive() || !target.isConnected) {
        return;
      }
      const high = stats.highScore
        ? `${stats.highScore.nickname} — ${stats.highScore.score}`
        : 'none yet';
      target.textContent = `DEADLINES SAVED: ${stats.totalSaved}\nHIGH SCORE: ${high}`;
      target.style.color = NEON.ink;
    } catch {
      if (!this.sys.isActive() || !target.isConnected) {
        return;
      }
      target.textContent = 'STATS UNAVAILABLE';
      target.style.color = NEON.hot;
    }
  }
}
