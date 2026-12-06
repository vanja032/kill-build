/**
 * Hud — top chrome bar above the canvas (sharp text).
 * Layout: [menu] [HP] [center] [XP] [fullscreen]
 * Only the top bar is interactive — not a full-screen pointer sink.
 */
import { getGameHost } from './domHost';
import type { HudModel } from './hudModel';

export type { HudModel } from './hudModel';

export class Hud {
  private readonly root: HTMLElement;
  readonly menuSlot: HTMLElement;
  readonly fsSlot: HTMLElement;
  private readonly hpLabel: HTMLElement;
  private readonly xpLabel: HTMLElement;
  private readonly timeText: HTMLElement;
  private readonly scoreText: HTMLElement;
  private readonly hpFill: HTMLElement;
  private readonly xpFill: HTMLElement;
  private readonly deadlineFill: HTMLElement;

  constructor(_scene?: unknown) {
    this.root = document.createElement('div');
    this.root.className = 'kb-hud';
    this.root.innerHTML = `
      <div class="kb-hud-action" data-menu-slot></div>
      <div class="kb-hud-side">
        <span class="kb-hud-label hot" data-hp>HP</span>
        <div class="kb-track hot"><div class="kb-fill" data-hp-fill></div></div>
      </div>
      <div class="kb-hud-center">
        <div class="kb-time" data-time>120</div>
        <div class="kb-score" data-score>SCORE 0</div>
        <div class="kb-deadline-label">DEADLINE</div>
        <div class="kb-track lime"><div class="kb-fill" data-deadline></div></div>
      </div>
      <div class="kb-hud-side right">
        <span class="kb-hud-label cyan" data-xp>XP</span>
        <div class="kb-track cyan"><div class="kb-fill" data-xp-fill></div></div>
      </div>
      <div class="kb-hud-action" data-fs-slot></div>
    `;
    const q = (sel: string) => {
      const el = this.root.querySelector(sel);
      if (!el) {
        throw new Error(`HUD missing ${sel}`);
      }
      return el as HTMLElement;
    };
    this.menuSlot = q('[data-menu-slot]');
    this.fsSlot = q('[data-fs-slot]');
    this.hpLabel = q('[data-hp]');
    this.xpLabel = q('[data-xp]');
    this.timeText = q('[data-time]');
    this.scoreText = q('[data-score]');
    this.hpFill = q('[data-hp-fill]');
    this.xpFill = q('[data-xp-fill]');
    this.deadlineFill = q('[data-deadline]');
    getGameHost().appendChild(this.root);
  }

  layout(_width: number): void {}

  update(model: HudModel): void {
    const hpRatio = model.maxHp > 0 ? Math.min(1, Math.max(0, model.hp / model.maxHp)) : 0;
    const xpRatio = Math.min(1, Math.max(0, model.xpFill));
    const deadline = Math.min(1, Math.max(0, model.deadlineFill));
    const shield = Math.max(0, Math.floor(model.shield ?? 0));
    this.hpLabel.textContent =
      shield > 0
        ? `HP ${Math.max(0, Math.floor(model.hp))}/${model.maxHp} +${shield}`
        : `HP ${Math.max(0, Math.floor(model.hp))}/${model.maxHp}`;
    this.xpLabel.textContent = `XP Lv${model.level}`;
    this.timeText.textContent = String(Math.max(0, Math.ceil(model.timeLeft)));
    this.scoreText.textContent = `SCORE ${Math.max(0, Math.floor(model.score))}`;
    this.hpFill.style.width = `${hpRatio * 100}%`;
    this.xpFill.style.width = `${xpRatio * 100}%`;
    this.deadlineFill.style.width = `${deadline * 100}%`;
  }

  destroy(): void {
    this.root.remove();
  }
}
