/**
 * FullscreenToggle — compact neon icon control for Fullscreen API.
 * Pass a HUD slot as `parent` in-run; omit for absolute corner on Menu.
 */
import type Phaser from 'phaser';
import { getGameHost } from './domHost';
import { onFullscreenLayoutChange, requestLandscapeLock } from './forceLandscape';

/** Enter fullscreen — corners expand outward. */
const ICON_ENTER = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>`;

/** Exit fullscreen — corners collapse inward. */
const ICON_EXIT = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="M8 3v5H3M16 3v5h5M8 21v-5H3M16 21v-5h5"/></svg>`;

export class FullscreenToggle {
  private readonly root: HTMLButtonElement;
  private readonly onChange: () => void;
  private readonly floating: boolean;

  constructor(private readonly game: Phaser.Game, parent?: HTMLElement) {
    const host = parent ?? getGameHost();
    this.floating = !parent;
    this.root = document.createElement('button');
    this.root.type = 'button';
    this.root.className = this.floating ? 'kb-fs-btn kb-fs-btn-float' : 'kb-hud-icon-btn';

    this.onChange = () => {
      this.syncIcon();
      // Remasure host so FS does not keep a too-small box (right-edge gap).
      onFullscreenLayoutChange(this.game);
      // Fullscreen resize often drops pointerups — notify scenes to clear pads.
      this.game.events.emit('kb-fullscreen-change', this.isFullscreen());
    };
    this.syncIcon();

    // pointerdown (not click): more reliable over the Phaser canvas on mobile.
    this.root.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      void this.toggle();
    });

    document.addEventListener('fullscreenchange', this.onChange);
    document.addEventListener('webkitfullscreenchange', this.onChange);
    host.appendChild(this.root);
  }

  private syncIcon(): void {
    const on = this.isFullscreen();
    this.root.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Enter fullscreen');
    this.root.title = on ? 'Exit fullscreen' : 'Fullscreen';
    this.root.innerHTML = on ? ICON_EXIT : ICON_ENTER;
  }

  private isFullscreen(): boolean {
    return Boolean(
      document.fullscreenElement ||
        (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement ||
        this.game.scale.isFullscreen,
    );
  }

  private async toggle(): Promise<void> {
    try {
      if (this.isFullscreen()) {
        if (this.game.scale.isFullscreen) {
          this.game.scale.stopFullscreen();
        }
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        } else {
          const doc = document as Document & {
            webkitExitFullscreen?: () => void;
          };
          doc.webkitExitFullscreen?.();
        }
      } else {
        void requestLandscapeLock();
        const target = getGameHost() as HTMLElement & {
          webkitRequestFullscreen?: () => void;
        };
        try {
          this.game.scale.startFullscreen();
        } catch {
          /* fall through */
        }
        if (!this.isFullscreen()) {
          if (target.requestFullscreen) {
            await target.requestFullscreen();
          } else {
            target.webkitRequestFullscreen?.();
          }
        }
      }
    } catch {
      this.root.setAttribute('aria-label', 'Fullscreen unavailable');
      this.root.title = 'Fullscreen unavailable';
      this.root.innerHTML =
        '<span style="font:10px monospace;color:#ff3366">!</span>';
    }
    this.syncIcon();
  }

  destroy(): void {
    document.removeEventListener('fullscreenchange', this.onChange);
    document.removeEventListener('webkitfullscreenchange', this.onChange);
    this.root.remove();
  }
}
