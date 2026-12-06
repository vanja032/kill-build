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
  private lastHpText = '';
  private lastXpText = '';
  private lastTimeText = '';
  private lastScoreText = '';
  private lastStatusText = '';
  private lastNetText = '';
  private lastNetQuality = '';
  private lastHpPct = -1;
  private lastXpPct = -1;
  private lastDeadlinePct = -1;
  private readonly statusLabel: HTMLElement;
  private readonly netLabel: HTMLElement;

  constructor(_scene?: unknown) {
    this.root = document.createElement('div');
    this.root.className = 'kb-hud';
    this.root.innerHTML = `
      <div class="kb-hud-action" data-menu-slot></div>
      <div class="kb-hud-side">
        <span class="kb-hud-label hot" data-hp>HP</span>
        <div class="kb-track hot"><div class="kb-fill" data-hp-fill></div></div>
        <div class="kb-hud-status" data-status hidden></div>
      </div>
      <div class="kb-hud-center">
        <div class="kb-time" data-time>120</div>
        <div class="kb-score" data-score>SCORE 0</div>
        <div class="kb-net" data-net hidden>PING —</div>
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
    this.statusLabel = q('[data-status]');
    this.netLabel = q('[data-net]');
    getGameHost().appendChild(this.root);
  }

  layout(_width: number): void {}

  update(model: HudModel): void {
    const hpRatio = model.maxHp > 0 ? Math.min(1, Math.max(0, model.hp / model.maxHp)) : 0;
    const xpRatio = Math.min(1, Math.max(0, model.xpFill));
    const deadline = Math.min(1, Math.max(0, model.deadlineFill));
    const hpText = `HP ${Math.max(0, Math.floor(model.hp))}/${model.maxHp}`;
    const xpText = `XP Lv${model.level}`;
    const timeText = String(Math.max(0, Math.ceil(model.timeLeft)));
    const scoreText = `SCORE ${Math.max(0, Math.floor(model.score))}`;
    const hpPct = Math.round(hpRatio * 200) / 2;
    const xpPct = Math.round(xpRatio * 200) / 2;
    const deadlinePct = Math.round(deadline * 200) / 2;
    if (hpText !== this.lastHpText) {
      this.lastHpText = hpText;
      this.hpLabel.textContent = hpText;
    }
    if (xpText !== this.lastXpText) {
      this.lastXpText = xpText;
      this.xpLabel.textContent = xpText;
    }
    if (timeText !== this.lastTimeText) {
      this.lastTimeText = timeText;
      this.timeText.textContent = timeText;
    }
    if (scoreText !== this.lastScoreText) {
      this.lastScoreText = scoreText;
      this.scoreText.textContent = scoreText;
    }
    if (hpPct !== this.lastHpPct) {
      this.lastHpPct = hpPct;
      this.hpFill.style.width = `${hpPct}%`;
    }
    if (xpPct !== this.lastXpPct) {
      this.lastXpPct = xpPct;
      this.xpFill.style.width = `${xpPct}%`;
    }
    if (deadlinePct !== this.lastDeadlinePct) {
      this.lastDeadlinePct = deadlinePct;
      this.deadlineFill.style.width = `${deadlinePct}%`;
    }
    const shield = Math.max(0, Math.floor(model.shield ?? 0));
    const bits: string[] = [];
    if (shield > 0) {
      bits.push(`SHD ${shield}`);
    }
    if (model.overdrive) {
      bits.push('OD');
    }
    const statusText = bits.join(' · ');
    if (statusText !== this.lastStatusText) {
      this.lastStatusText = statusText;
      if (statusText) {
        this.statusLabel.hidden = false;
        this.statusLabel.textContent = statusText;
        this.statusLabel.classList.toggle('od', Boolean(model.overdrive));
      } else {
        this.statusLabel.hidden = true;
        this.statusLabel.textContent = '';
        this.statusLabel.classList.remove('od');
      }
    }

    const ping = model.pingMs;
    if (typeof ping === 'number' && ping >= 0) {
      const hz = Math.max(0, model.snapHz ?? 0);
      const kbps = Math.max(0, model.kbps ?? 0);
      const quality = model.netQuality ?? 'ok';
      const netText =
        kbps > 0
          ? `PING ${Math.round(ping)} · ${hz.toFixed(0)} Hz · ${Math.round(kbps)} kb/s`
          : `PING ${Math.round(ping)} · ${hz.toFixed(0)} Hz`;
      if (netText !== this.lastNetText || quality !== this.lastNetQuality) {
        this.lastNetText = netText;
        this.lastNetQuality = quality;
        this.netLabel.hidden = false;
        this.netLabel.textContent = netText;
        this.netLabel.classList.remove('good', 'ok', 'bad');
        this.netLabel.classList.add(quality);
      }
    } else if (this.lastNetText) {
      this.lastNetText = '';
      this.lastNetQuality = '';
      this.netLabel.hidden = true;
      this.netLabel.textContent = '';
      this.netLabel.classList.remove('good', 'ok', 'bad');
    }
  }

  destroy(): void {
    this.root.remove();
  }
}
