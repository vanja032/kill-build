/**
 * FullscreenToggle — compact neon icon control for Fullscreen API.
 */
import type Phaser from 'phaser';
import { getGameHost } from './domHost';
import { requestLandscapeLock } from './forceLandscape';

/** Enter fullscreen — corners expand outward. */
const ICON_ENTER = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>`;

/** Exit fullscreen — corners collapse inward. */
const ICON_EXIT = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="M8 3v5H3M16 3v5h5M8 21v-5H3M16 21v-5h5"/></svg>`;

export class FullscreenToggle {
  private readonly root: HTMLButtonElement;
  private readonly onChange: () => void;

  constructor(private readonly game: Phaser.Game, parent?: HTMLElement) {
    const host = parent ?? getGameHost();
    this.root = document.createElement('button');
    this.root.type = 'button';
    this.root.style.cssText = [
      'position:absolute',
      'top:max(8px, env(safe-area-inset-top, 0px))',
      'right:max(8px, env(safe-area-inset-right, 0px))',
      'z-index:60',
      'width:36px',
      'height:36px',
      'padding:0',
      'display:grid',
      'place-items:center',
      'color:#00f0ff',
      'background:#0a1020',
      'border:2px solid #00f0ff',
      'border-radius:0',
      'cursor:pointer',
      'touch-action:manipulation',
      '-webkit-tap-highlight-color:transparent',
      'pointer-events:auto',
      'box-shadow:0 0 10px rgba(0,240,255,0.4)',
      'line-height:0',
    ].join(';');

    this.onChange = () => this.syncIcon();
    this.syncIcon();

    this.root.addEventListener('click', (e) => {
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
        this.game.scale.startFullscreen();
        if (!this.game.scale.isFullscreen) {
          const el = document.documentElement as HTMLElement & {
            webkitRequestFullscreen?: () => void;
          };
          if (el.requestFullscreen) {
            await el.requestFullscreen();
          } else {
            el.webkitRequestFullscreen?.();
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
