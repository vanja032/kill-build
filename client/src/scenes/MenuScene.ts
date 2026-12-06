/**
 * MenuScene — neon bit title + stats; nickname + Start as DOM form.
 * Canvas behind chrome: ambient player firing into empty space.
 */
import Phaser from 'phaser';
import { fetchStats } from '../api/client';
import { preloadGameAudio, startBgm } from '../audio/GameAudio';
import { NEON, paintNeonBackdrop } from '../config/theme';
import { BULLET, BULLET_ANIM, bulletFrameKey } from '../entities/Bullet';
import { getGameHost } from '../ui/domHost';
import { FullscreenToggle } from '../ui/FullscreenToggle';
import { ensureLandscape, requestLandscapeLock } from '../ui/forceLandscape';
import { NicknameInput } from '../ui/NicknameInput';
import { MenuAmbient } from '../visuals/MenuAmbient';

export class MenuScene extends Phaser.Scene {
  private nickname: NicknameInput | undefined;
  private fullscreen: FullscreenToggle | undefined;
  private backdrop: Phaser.GameObjects.Container | undefined;
  private ambient: MenuAmbient | undefined;
  private chrome: HTMLElement | undefined;
  private bulletsReady = false;

  constructor() {
    super('Menu');
  }

  preload(): void {
    BULLET.frames.forEach((path, index) => {
      const key = bulletFrameKey(index + 1);
      if (!this.textures.exists(key)) {
        this.load.image(key, path);
      }
    });
    preloadGameAudio(this);
  }

  create(): void {
    ensureLandscape(this.game);
    this.ensureBulletAnim();
    startBgm(this);

    this.scene.stop('GameOver');
    this.scene.stop('Game');
    this.scene.stop('Upgrade');
    this.scene.stop('Multiplayer');
    this.cameras.main.setBackgroundColor(NEON.bg);

    // Scene instances are reused — clear stale GO refs from the last visit.
    this.resetDisplayRefs();
    this.layout();

    this.ambient = new MenuAmbient(this);
    this.ambient.layout(this.scale.width, this.scale.height);

    this.fullscreen = new FullscreenToggle(this.game);

    const existing = this.registry.get('nickname');
    const boothCoop =
      typeof location !== 'undefined' &&
      new URLSearchParams(location.search).get('play') === 'coop';
    this.nickname = new NicknameInput(undefined, {
      initial: typeof existing === 'string' ? existing : undefined,
      boothCoop,
      onStart: (nick) => {
        this.registry.set('nickname', nick);
        this.registry.set('mpLaunch', { nickname: nick, sandbox: false });
        void requestLandscapeLock();
        this.teardownDom();
        this.scene.start('Multiplayer');
      },
      onSolo: (nick) => {
        this.registry.set('nickname', nick);
        void requestLandscapeLock();
        this.teardownDom();
        this.scene.start('Game');
      },
      onSandbox: (nick) => {
        this.registry.set('nickname', nick);
        this.registry.set('mpLaunch', { nickname: nick, sandbox: true });
        void requestLandscapeLock();
        this.teardownDom();
        this.scene.start('Multiplayer');
      },
    });

    this.scale.on('resize', this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onResize, this);
      this.teardownDom();
      this.ambient?.destroy();
      this.ambient = undefined;
      this.resetDisplayRefs();
    });
  }

  update(time: number, delta: number): void {
    this.ambient?.update(time, delta);
  }

  private ensureBulletAnim(): void {
    for (let i = 1; i <= BULLET.frameCount; i += 1) {
      const key = bulletFrameKey(i);
      if (this.textures.exists(key)) {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
        this.bulletsReady = true;
      }
    }
    if (this.bulletsReady && !this.anims.exists(BULLET_ANIM)) {
      this.anims.create({
        key: BULLET_ANIM,
        frames: BULLET.frames.map((_, index) => ({ key: bulletFrameKey(index + 1) })),
        frameRate: BULLET.frameRate,
        repeat: -1,
      });
    }
  }

  private onResize(gameSize: Phaser.Structs.Size): void {
    if (gameSize.width < 2 || gameSize.height < 2) {
      return;
    }
    this.cameras.main.setSize(gameSize.width, gameSize.height);
    this.layout();
    this.ambient?.layout(gameSize.width, gameSize.height);
  }

  private layout(): void {
    this.backdrop?.destroy(true);
    this.backdrop = paintNeonBackdrop(this, { frameColor: 0x00f0ff, framePad: 2 });

    if (!this.chrome) {
      const root = document.createElement('div');
      root.className = 'kb-menu';
      root.innerHTML = `
        <h1>KILL//BUILD</h1>
        <p class="tag">Kill bugs. Build power. Solo or Multiplayer.</p>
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
