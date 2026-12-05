/**
 * UpgradeScene — neon pick of 1 of 3 products; scales to short landscape phones.
 */
import Phaser from 'phaser';
import type { UpgradeId } from '@kill-build/shared';
import { UPGRADES } from '../config/constants';
import { NEON, NEON_HEX, neonMono, neonPixel } from '../config/theme';
import type { RunState } from '../systems/runState';
import { ensureLandscape } from '../ui/forceLandscape';
import { upgradeCardsForRun } from '../upgrades/catalog';

export interface UpgradeSceneData {
  run: RunState;
}

type CardBits = {
  bg: Phaser.GameObjects.Rectangle;
  bracket: Phaser.GameObjects.Graphics;
  title: Phaser.GameObjects.Text;
  blurb: Phaser.GameObjects.Text;
  level: Phaser.GameObjects.Text;
  id: UpgradeId;
  accent: number;
};

export class UpgradeScene extends Phaser.Scene {
  private run: RunState | undefined;
  private dim: Phaser.GameObjects.Rectangle | undefined;
  private heading: Phaser.GameObjects.Text | undefined;
  private cards: CardBits[] = [];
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
    const run =
      this.run ?? (this.registry.get('upgradeRun') as RunState | undefined);
    if (!run) {
      this.closeWithoutPick();
      return;
    }
    this.run = run;

    this.cameras.main.setBackgroundColor(NEON.bg);
    this.cards = [];
    this.buildUi();
    this.layout();

    this.scale.on('resize', this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onResize, this);
      this.cards = [];
      this.dim = undefined;
      this.heading = undefined;
    });
  }

  private onResize(gameSize: Phaser.Structs.Size): void {
    if (gameSize.width < 2 || gameSize.height < 2 || !this.sys.isActive()) {
      return;
    }
    this.cameras.main.setSize(gameSize.width, gameSize.height);
    this.layout();
  }

  private buildUi(): void {
    const run = this.run!;
    this.dim = this.add.rectangle(0, 0, 4, 4, NEON_HEX.bg, 0.92).setOrigin(0.5);

    this.heading = this.add
      .text(0, 0, 'LEVEL UP — PICK ONE', neonPixel({ fontSize: '16px', color: NEON.yellow }, 'yellow'))
      .setOrigin(0.5);

    for (const card of upgradeCardsForRun(run)) {
      const stack = run.upgrades[card.id];
      const atMax = stack >= UPGRADES.maxStack;

      const bg = this.add
        .rectangle(0, 0, 100, 100, NEON_HEX.panel)
        .setStrokeStyle(2, card.accent)
        .setInteractive({ useHandCursor: true });

      const bracket = this.add.graphics();

      const title = this.add
        .text(
          0,
          0,
          card.title.toUpperCase(),
          neonPixel({ fontSize: '11px', color: NEON.ink, align: 'center' }),
        )
        .setOrigin(0.5, 0);

      const blurb = this.add
        .text(
          0,
          0,
          card.blurb,
          neonMono({
            fontSize: '14px',
            color: NEON.muted,
            align: 'center',
            lineSpacing: 4,
          }),
        )
        .setOrigin(0.5);

      const level = this.add
        .text(
          0,
          0,
          atMax ? 'MAX Lv 3/3' : `Lv ${stack}/3 → ${stack + 1}`,
          neonMono(
            { fontSize: '14px', color: atMax ? NEON.hot : NEON.lime },
            atMax ? 'hot' : 'lime',
          ),
        )
        .setOrigin(0.5);

      bg.on('pointerdown', () => {
        this.pick(card.id);
      });
      bg.on('pointerover', () => {
        bg.setFillStyle(0x121a30);
        bg.setStrokeStyle(3, card.accent);
      });
      bg.on('pointerout', () => {
        bg.setFillStyle(NEON_HEX.panel);
        bg.setStrokeStyle(2, card.accent);
      });

      this.cards.push({
        bg,
        bracket,
        title,
        blurb,
        level,
        id: card.id,
        accent: card.accent,
      });
    }
  }

  private layout(): void {
    const { width, height } = this.scale;
    const padX = Math.max(12, Math.round(width * 0.025));
    const padY = Math.max(10, Math.round(height * 0.04));
    const gap = Math.max(8, Math.min(20, Math.round(width * 0.016)));
    const n = this.cards.length;

    const titleH = Math.max(18, Math.min(30, Math.floor(height * 0.09)));
    const headingY = padY + titleH * 0.45;
    const contentTop = padY + titleH + 4;
    const contentBottom = height - padY;
    const contentH = Math.max(110, contentBottom - contentTop);

    // Fit 3 columns; grow on desktop, shrink on short landscape phones.
    const cardW = Math.min(
      300,
      Math.floor((width - padX * 2 - gap * (n - 1)) / n),
    );
    const cardH = Math.min(
      contentH,
      Math.max(Math.round(cardW * 0.95), Math.round(height * 0.58)),
      Math.round(height * 0.78),
    );
    const totalW = n * cardW + (n - 1) * gap;
    const startX = width / 2 - totalW / 2 + cardW / 2;
    const cardY = contentTop + contentH / 2;

    const titlePx = Math.max(9, Math.min(14, Math.floor(cardW / 13)));
    const bodyPx = Math.max(11, Math.min(16, Math.floor(cardW / 15)));
    const headPx = Math.max(11, Math.min(20, Math.floor(width / 40)));
    const inset = Math.max(10, Math.floor(cardW * 0.08));

    this.dim?.setPosition(width / 2, height / 2).setSize(width, height);
    this.heading
      ?.setPosition(width / 2, headingY)
      .setStyle({ fontSize: `${headPx}px` });

    this.cards.forEach((bits, i) => {
      const x = startX + i * (cardW + gap);
      bits.bg.setPosition(x, cardY);
      bits.bg.setSize(cardW, cardH);
      bits.bg.setDisplaySize(cardW, cardH);
      bits.bg.setStrokeStyle(2, bits.accent);
      // setSize invalidates the old hit area — rebuild for taps after resize.
      bits.bg.removeInteractive();
      bits.bg.setInteractive({ useHandCursor: true });

      const hw = cardW / 2;
      const hh = cardH / 2;
      const t = Math.min(14, Math.floor(Math.min(cardW, cardH) * 0.08));
      bits.bracket.clear();
      bits.bracket.lineStyle(2, bits.accent, 0.95);
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const) {
        const cx = x + sx * (hw - 5);
        const cy = cardY + sy * (hh - 5);
        bits.bracket.lineBetween(cx, cy, cx - sx * t, cy);
        bits.bracket.lineBetween(cx, cy, cx, cy - sy * t);
      }

      bits.title
        .setPosition(x, cardY - hh + inset)
        .setStyle({ fontSize: `${titlePx}px` })
        .setWordWrapWidth(Math.max(40, cardW - inset * 2));

      bits.blurb
        .setPosition(x, cardY)
        .setStyle({ fontSize: `${bodyPx}px`, lineSpacing: 3 })
        .setWordWrapWidth(Math.max(40, cardW - inset * 2));

      bits.level
        .setPosition(x, cardY + hh - inset - 2)
        .setStyle({ fontSize: `${bodyPx}px` });
    });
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
    this.scene.stop('Upgrade');
    this.scene.resume('Game');
  }

  private closeWithoutPick(): void {
    this.scene.stop('Upgrade');
    this.scene.resume('Game');
  }
}
