/**
 * Hud — compact neon chrome, edge-aware layout (no letterbox inset).
 */
import Phaser from 'phaser';
import { NEON, NEON_HEX, neonMono, neonPixel } from '../config/theme';

export interface HudModel {
  hp: number;
  maxHp: number;
  xpFill: number;
  level: number;
  score: number;
  timeLeft: number;
  deadlineFill: number;
}

export class Hud {
  private readonly hpLabel: Phaser.GameObjects.Text;
  private readonly xpLabel: Phaser.GameObjects.Text;
  private readonly timeText: Phaser.GameObjects.Text;
  private readonly scoreText: Phaser.GameObjects.Text;
  private readonly bars: Phaser.GameObjects.Graphics;
  private viewW = 0;
  private sideBarWidth = 200;
  private deadlineWidth = 280;
  private pad = 12;
  private lastModel: HudModel | null = null;

  constructor(scene: Phaser.Scene) {
    this.hpLabel = scene.add
      .text(0, 0, 'HP', neonMono({ fontSize: '14px', color: NEON.hot }, 'hot'))
      .setScrollFactor(0)
      .setDepth(21);
    this.xpLabel = scene.add
      .text(0, 0, 'XP', neonMono({ fontSize: '14px', color: NEON.cyan }, 'cyan'))
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(21);
    this.timeText = scene.add
      .text(0, 0, '120', neonPixel({ fontSize: '18px', color: NEON.yellow }, 'yellow'))
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(21);
    this.scoreText = scene.add
      .text(0, 0, 'SCORE 0', neonMono({ fontSize: '14px', color: NEON.muted }))
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(21);

    this.bars = scene.add.graphics().setScrollFactor(0).setDepth(20);
    this.layout(scene.scale.width);
  }

  layout(width: number): void {
    this.viewW = width;
    this.pad = Math.max(10, Math.min(18, Math.round(width * 0.018)));
    // Leave room for the 36px FS icon on the right.
    this.sideBarWidth = Math.max(110, Math.min(220, Math.round(width * 0.2)));
    this.deadlineWidth = Math.max(140, Math.min(360, Math.round(width * 0.32)));

    const top = this.pad;
    this.hpLabel.setPosition(this.pad, top);
    this.xpLabel.setPosition(width - this.pad - 44, top);
    this.timeText.setPosition(width / 2, top);
    this.scoreText.setPosition(width / 2, top + 22);

    if (this.lastModel) {
      this.update(this.lastModel);
    } else {
      this.redrawBars(1, 0, 0);
    }
  }

  update(model: HudModel): void {
    this.lastModel = model;
    const hpRatio = model.maxHp > 0 ? Phaser.Math.Clamp(model.hp / model.maxHp, 0, 1) : 0;
    const xpRatio = Phaser.Math.Clamp(model.xpFill, 0, 1);
    const deadline = Phaser.Math.Clamp(model.deadlineFill, 0, 1);

    this.hpLabel.setText(`HP ${Math.max(0, Math.floor(model.hp))}/${model.maxHp}`);
    this.xpLabel.setText(`XP Lv${model.level}`);
    this.timeText.setText(String(Math.max(0, Math.ceil(model.timeLeft))));
    this.scoreText.setText(`SCORE ${Math.max(0, Math.floor(model.score))}`);
    this.redrawBars(hpRatio, xpRatio, deadline);
  }

  destroy(): void {
    this.hpLabel.destroy();
    this.xpLabel.destroy();
    this.timeText.destroy();
    this.scoreText.destroy();
    this.bars.destroy();
  }

  private redrawBars(hp: number, xp: number, deadline: number): void {
    const g = this.bars;
    g.clear();
    const barH = 10;
    const barY = this.pad + 20;
    const w = this.viewW;

    // HP track + fill (left)
    g.fillStyle(NEON_HEX.track, 1);
    g.fillRect(this.pad, barY, this.sideBarWidth, barH);
    g.lineStyle(2, NEON_HEX.hot, 0.95);
    g.strokeRect(this.pad, barY, this.sideBarWidth, barH);
    g.fillStyle(NEON_HEX.hot, 1);
    g.fillRect(this.pad, barY, this.sideBarWidth * hp, barH);

    // XP track + fill (right, clear of FS button)
    const xpX = w - this.pad - 44 - this.sideBarWidth;
    g.fillStyle(NEON_HEX.track, 1);
    g.fillRect(xpX, barY, this.sideBarWidth, barH);
    g.lineStyle(2, NEON_HEX.cyan, 0.95);
    g.strokeRect(xpX, barY, this.sideBarWidth, barH);
    g.fillStyle(NEON_HEX.cyan, 1);
    g.fillRect(xpX, barY, this.sideBarWidth * xp, barH);

    // Deadline (center)
    const dY = this.pad + 48;
    const dX = w / 2 - this.deadlineWidth / 2;
    g.fillStyle(NEON_HEX.track, 1);
    g.fillRect(dX, dY, this.deadlineWidth, 8);
    g.lineStyle(2, NEON_HEX.lime, 0.9);
    g.strokeRect(dX, dY, this.deadlineWidth, 8);
    g.fillStyle(NEON_HEX.lime, 1);
    g.fillRect(dX, dY, this.deadlineWidth * deadline, 8);
  }
}
