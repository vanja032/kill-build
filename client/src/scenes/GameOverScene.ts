/**
 * GameOverScene — result panel is HTML above the canvas.
 */
import Phaser from 'phaser';
import { submitRun } from '../api/client';
import { NEON } from '../config/theme';
import { ensureLandscape } from '../ui/forceLandscape';
import { getGameHost } from '../ui/domHost';
import { readStoredNickname } from '../ui/NicknameInput';
import type { RunResult } from './GameScene';

export class GameOverScene extends Phaser.Scene {
  private result: RunResult | undefined;
  private panel: HTMLElement | undefined;
  private statusText: HTMLElement | undefined;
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

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.panel?.remove();
      this.panel = undefined;
      this.statusText = undefined;
    });

    if (this.nickname.length >= 1) {
      void this.autoSave(this.nickname);
    } else {
      this.setStatus('NO NICKNAME — RETURN TO MENU', NEON.hot);
    }
  }

  private buildUi(): void {
    const saved = this.result?.saved === true;
    const title = saved ? 'DEADLINE SAVED' : 'BUILD FAILED';
    const kills = this.result?.kills ?? 0;
    const score = Math.floor(this.result?.score ?? 0);
    const timeLeft = Math.max(0, Math.floor(this.result?.timeLeft ?? 0));
    const pilot = this.nickname.length > 0 ? this.nickname : 'NO NAME';

    const banner = saved ? 'CONGRATS' : 'EXCEPTION';
    const accent = saved ? NEON.lime : NEON.hot;
    const root = document.createElement('div');
    root.className = 'kb-over';
    root.innerHTML = `
      <p class="kb-over-banner" style="color:${accent};text-shadow:0 0 16px ${accent}">${banner}</p>
      <h2 style="color:${accent};text-shadow:0 0 12px ${accent}">${title}</h2>
      <p class="stats"></p>
      <p class="status" data-status></p>
      <div class="actions">
        <button type="button" class="kb-btn kb-btn-lime" data-again>PLAY AGAIN</button>
        <button type="button" class="kb-btn" data-menu>MENU</button>
      </div>
    `;
    const stats = root.querySelector('.stats');
    if (stats) {
      const safePilot = pilot
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
      stats.innerHTML =
        `PILOT  ${safePilot}<br>` +
        `<span class="kb-stat-kills">KILLS  ${kills}</span>    ` +
        `<span class="kb-stat-score">SCORE  ${score}</span>    ` +
        `<span class="kb-stat-time">TIME  ${timeLeft}<span class="kb-time-unit">s</span></span>`;
    }
    const status = root.querySelector('[data-status]');
    if (!(status instanceof HTMLElement)) {
      return;
    }
    this.statusText = status;
    root.querySelector('[data-again]')?.addEventListener('click', () => {
      ensureLandscape(this.game);
      this.panel?.remove();
      this.scene.stop('GameOver');
      this.scene.start('Game');
    });
    root.querySelector('[data-menu]')?.addEventListener('click', () => {
      ensureLandscape(this.game);
      this.panel?.remove();
      this.scene.stop('GameOver');
      this.scene.start('Menu');
    });
    this.panel = root;
    getGameHost().appendChild(root);
  }

  private resolveNickname(): string {
    const fromRegistry = this.registry.get('nickname');
    if (typeof fromRegistry === 'string' && fromRegistry.trim().length >= 1) {
      return fromRegistry.trim().slice(0, 16);
    }
    return readStoredNickname();
  }

  private async autoSave(nickname: string): Promise<void> {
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
    if (!this.statusText) {
      return;
    }
    this.statusText.textContent = text;
    this.statusText.style.color = color;
  }
}
