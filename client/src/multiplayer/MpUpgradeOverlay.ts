/**
 * Non-pause co-op upgrade picker — game keeps running under the strip.
 */
import {
  MP_PRODUCT_LABEL,
  MP_PRODUCT_PURPOSE,
  type MpProductId,
  type ServerMessage,
} from '@kill-build/shared';
import { productAboutForUpgrade } from '../upgrades/catalog';
import { getGameHost } from '../ui/domHost';

type UpgradeChoice = Extract<
  ServerMessage,
  { type: 'UPGRADE_AVAILABLE' }
>['choices'][number];

const PRODUCT_ACCENT: Record<MpProductId, string> = {
  idea: '#ff9f1c',
  clion: '#00f0ff',
  junie: '#ff2bd6',
  air: '#39ff14',
  pycharm: '#21d789',
  webstorm: '#00c1d5',
  rider: '#c70a6e',
  datagrip: '#3d8cf0',
  goland: '#3ed5c2',
  rustrover: '#dea584',
  phpstorm: '#b345f1',
  rubymine: '#fc0d1b',
  teamcity: '#1ec9f1',
  youtrack: '#4ade80',
  qodana: '#8b5cf6',
  resharper: '#fed14c',
  dotmemory: '#f97316',
  dottrace: '#38bdf8',
  dotcover: '#a3e635',
  toolbox: '#94a3b8',
};

function asProduct(id: string): MpProductId | null {
  return id in PRODUCT_ACCENT ? (id as MpProductId) : null;
}

export class MpUpgradeOverlay {
  private root: HTMLDivElement | null = null;
  private aboutEl: HTMLDivElement | null = null;
  private aboutTimer: number | null = null;
  private timerEl: HTMLSpanElement | null = null;
  private expiresAtPerf = 0;
  private picked = false;
  private onSelect: ((id: string) => void) | null = null;

  show(
    info: {
      level: number;
      choices: UpgradeChoice[];
      expiresAtMs: number;
      serverTimeMs: number;
      localServerTimeMs: number;
    },
    onSelect: (id: string) => void,
  ): void {
    this.hide();
    this.picked = false;
    this.onSelect = onSelect;
    const remaining = Math.max(0, info.expiresAtMs - info.serverTimeMs);
    this.expiresAtPerf = performance.now() + remaining;

    const root = document.createElement('div');
    root.className = 'kb-mp-upgrade';
    const heading = document.createElement('div');
    heading.className = 'kb-mp-upgrade-head';
    heading.innerHTML = `<strong>LEVEL ${info.level}</strong> — pick one <span class="kb-mp-upgrade-timer"></span>`;
    this.timerEl = heading.querySelector('.kb-mp-upgrade-timer');

    const row = document.createElement('div');
    row.className = 'kb-mp-upgrade-cards';

    for (const card of info.choices) {
      const product = asProduct(card.product) ?? 'toolbox';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kb-mp-upgrade-card';
      btn.style.setProperty('--accent', PRODUCT_ACCENT[product]);
      const purpose = document.createElement('span');
      purpose.className = 'kb-mp-upgrade-purpose';
      purpose.textContent = MP_PRODUCT_PURPOSE[product];
      const icon = document.createElement('img');
      icon.src = `/assets/upgrades/${product}.svg`;
      icon.alt = product;
      icon.width = 36;
      icon.height = 36;
      icon.draggable = false;
      const title = document.createElement('strong');
      title.textContent = MP_PRODUCT_LABEL[product];
      const power = document.createElement('span');
      power.className = 'kb-mp-upgrade-power';
      power.textContent = card.title;
      const blurb = document.createElement('span');
      blurb.className = 'kb-mp-upgrade-blurb';
      blurb.textContent = card.blurb;
      btn.append(purpose, icon, title, power, blurb);
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.pick(card.id, product, card.title);
      });
      row.appendChild(btn);
    }

    root.append(heading, row);
    this.root = root;
    getGameHost().appendChild(root);
    this.tick(performance.now());
  }

  tick(nowPerfMs: number): void {
    if (!this.root || this.picked) {
      return;
    }
    const left = this.expiresAtPerf - nowPerfMs;
    if (this.timerEl) {
      this.timerEl.textContent = `(${Math.max(0, Math.ceil(left / 1000))}s)`;
    }
  }

  private pick(id: string, product: MpProductId, powerTitle: string): void {
    if (this.picked) {
      return;
    }
    this.picked = true;
    this.onSelect?.(id);
    this.hidePicker();
    this.showToolAbout(id, product, powerTitle);
  }

  /** Non-pause booth education toast — does not freeze the room. */
  private showToolAbout(id: string, product: MpProductId, powerTitle: string): void {
    this.clearAbout();
    const info = productAboutForUpgrade(id);
    const el = document.createElement('div');
    el.className = 'kb-mp-about';
    el.style.setProperty('--accent', PRODUCT_ACCENT[product]);
    if (info) {
      el.innerHTML =
        `<img src="${info.icon}" alt="" width="40" height="40" draggable="false" />` +
        `<div><strong>${info.productLabel}</strong>` +
        `<span class="kb-mp-about-purpose">${info.toolPurpose}</span>` +
        `<span class="kb-mp-about-power">Unlocked: ${info.powerTitle}</span>` +
        `<p>${info.about}</p></div>`;
    } else {
      el.innerHTML =
        `<img src="/assets/upgrades/${product}.svg" alt="" width="40" height="40" draggable="false" />` +
        `<div><strong>${MP_PRODUCT_LABEL[product]}</strong>` +
        `<span class="kb-mp-about-purpose">${MP_PRODUCT_PURPOSE[product]}</span>` +
        `<span class="kb-mp-about-power">Unlocked: ${powerTitle}</span></div>`;
    }
    this.aboutEl = el;
    getGameHost().appendChild(el);
    this.aboutTimer = window.setTimeout(() => this.clearAbout(), 4500);
  }

  private clearAbout(): void {
    if (this.aboutTimer !== null) {
      window.clearTimeout(this.aboutTimer);
      this.aboutTimer = null;
    }
    this.aboutEl?.remove();
    this.aboutEl = null;
  }

  private hidePicker(): void {
    this.root?.remove();
    this.root = null;
    this.timerEl = null;
    this.onSelect = null;
  }

  hide(): void {
    this.hidePicker();
    this.clearAbout();
  }
}
