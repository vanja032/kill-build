/**
 * UpgradeScene — unique power cards (official JetBrains product icons).
 */
import Phaser from 'phaser';
import type { UpgradeId } from '@kill-build/shared';
import { NEON } from '../config/theme';
import type { RunState } from '../systems/runState';
import { getGameHost } from '../ui/domHost';
import { ensureLandscape } from '../ui/forceLandscape';
import { upgradeCardsForRun } from '../upgrades/catalog';

export interface UpgradeSceneData {
  run: RunState;
}

export class UpgradeScene extends Phaser.Scene {
  private run: RunState | undefined;
  private panel: HTMLElement | undefined;
  private picked = false;

  constructor() {
    super('Upgrade');
  }

  init(data: UpgradeSceneData): void {
    this.run = data?.run;
    this.picked = false;
  }

  create(): void {
    ensureLandscape(this.game);
    const run = this.run ?? (this.registry.get('upgradeRun') as RunState | undefined);
    if (!run) {
      this.closeWithoutPick();
      return;
    }
    this.run = run;
    this.cameras.main.setBackgroundColor(NEON.bg);
    this.buildUi(run);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.panel?.remove();
      this.panel = undefined;
    });
  }

  private buildUi(run: RunState): void {
    const root = document.createElement('div');
    root.className = 'kb-upgrade';
    const heading = document.createElement('h2');
    heading.textContent = 'LEVEL UP — PICK ONE';
    heading.style.color = '#ffe566';
    heading.style.textShadow = '0 0 12px rgba(255,229,102,0.8)';
    const row = document.createElement('div');
    row.className = 'kb-cards';

    const cards = upgradeCardsForRun(run);
    if (cards.length === 0) {
      const empty = document.createElement('p');
      empty.textContent = 'ALL POWERS UNLOCKED';
      empty.style.color = NEON.lime;
      const cont = document.createElement('button');
      cont.type = 'button';
      cont.className = 'kb-btn kb-btn-lime';
      cont.textContent = 'CONTINUE';
      cont.addEventListener('click', () => this.closeWithoutPick());
      root.append(heading, empty, cont);
      this.panel = root;
      getGameHost().appendChild(root);
      return;
    }

    for (const card of cards) {
      const wrap = document.createElement('div');
      wrap.className = 'kb-card-wrap';
      const purpose = document.createElement('p');
      purpose.className = 'kb-tool-purpose';
      purpose.textContent = card.toolPurpose;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'kb-card';
      button.style.setProperty('--accent', `#${card.accent.toString(16).padStart(6, '0')}`);
      const icon = document.createElement('img');
      icon.className = 'kb-card-icon';
      icon.src = card.icon;
      icon.alt = card.productLabel;
      icon.width = 48;
      icon.height = 48;
      icon.decoding = 'async';
      icon.draggable = false;
      const title = document.createElement('strong');
      title.className = 'kb-card-product';
      title.textContent = card.productLabel.toUpperCase();
      const power = document.createElement('span');
      power.className = 'kb-card-power';
      power.textContent = card.powerTitle;
      const blurb = document.createElement('span');
      blurb.className = 'kb-card-blurb';
      blurb.textContent = card.blurb;
      button.append(icon, title, power, blurb);
      button.addEventListener('click', () => {
        this.pick(card.id);
      });
      wrap.append(purpose, button);
      row.append(wrap);
    }

    root.append(heading, row);
    this.panel = root;
    getGameHost().appendChild(root);
  }

  private pick(id: UpgradeId): void {
    if (this.picked) {
      return;
    }
    this.picked = true;
    const game = this.scene.get('Game') as Phaser.Scene & {
      onUpgradePicked?: (upgradeId: UpgradeId) => void;
    };
    if (typeof game.onUpgradePicked === 'function') {
      game.onUpgradePicked(id);
    }
    this.panel?.remove();
    this.scene.stop('Upgrade');
    this.scene.resume('Game');
  }

  private closeWithoutPick(): void {
    this.panel?.remove();
    this.scene.stop('Upgrade');
    this.scene.resume('Game');
  }
}
