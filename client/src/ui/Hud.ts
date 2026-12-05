/**
 * Hud — Health bar (left), XP bar (right), timer + deadline (center).
 */
import Phaser from 'phaser';

export interface HudModel {
  hp: number;
  maxHp: number;
  /** 0..1 progress toward next level. */
  xpFill: number;
  level: number;
  score: number;
  timeLeft: number;
  deadlineFill: number;
}

export class Hud {
  private readonly root: Phaser.GameObjects.Container;
  private readonly hpLabel: Phaser.GameObjects.Text;
  private readonly hpBg: Phaser.GameObjects.Rectangle;
  private readonly hpFill: Phaser.GameObjects.Rectangle;
  private readonly xpLabel: Phaser.GameObjects.Text;
  private readonly xpBg: Phaser.GameObjects.Rectangle;
  private readonly xpFillBar: Phaser.GameObjects.Rectangle;
  private readonly timeText: Phaser.GameObjects.Text;
  private readonly scoreText: Phaser.GameObjects.Text;
  private readonly deadlineBg: Phaser.GameObjects.Rectangle;
  private readonly deadlineFill: Phaser.GameObjects.Rectangle;
  private readonly sideBarWidth = 220;
  private readonly sideBarHeight = 14;
  private readonly deadlineWidth = 320;

  constructor(scene: Phaser.Scene) {
    const { width } = scene.scale;
    /** Inset from canvas edge so HP/XP bars are not flush. */
    const pad = 48;
    const barY = pad + 28;

    this.hpLabel = scene.add.text(pad, pad, 'HP', {
      fontFamily: 'Segoe UI, sans-serif',
      fontSize: '16px',
      color: '#f2f5f8',
    });
    this.hpBg = scene.add.rectangle(pad, barY, this.sideBarWidth, this.sideBarHeight, 0x21262d);
    this.hpBg.setOrigin(0, 0.5);
    this.hpFill = scene.add.rectangle(pad, barY, this.sideBarWidth, this.sideBarHeight, 0xe5534b);
    this.hpFill.setOrigin(0, 0.5);

    this.xpLabel = scene.add
      .text(width - pad, pad, 'XP', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '16px',
        color: '#f2f5f8',
      })
      .setOrigin(1, 0);
    this.xpBg = scene.add.rectangle(
      width - pad,
      barY,
      this.sideBarWidth,
      this.sideBarHeight,
      0x21262d,
    );
    this.xpBg.setOrigin(1, 0.5);
    this.xpFillBar = scene.add.rectangle(
      width - pad - this.sideBarWidth,
      barY,
      0,
      this.sideBarHeight,
      0x3d8bfd,
    );
    this.xpFillBar.setOrigin(0, 0.5);

    this.timeText = scene.add
      .text(width / 2, pad, '120', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '22px',
        color: '#f2f5f8',
      })
      .setOrigin(0.5, 0);

    this.scoreText = scene.add
      .text(width / 2, pad + 26, 'Score 0', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '14px',
        color: '#9aa7b5',
      })
      .setOrigin(0.5, 0);

    const deadlineY = pad + 58;
    this.deadlineBg = scene.add.rectangle(
      width / 2,
      deadlineY,
      this.deadlineWidth,
      10,
      0x21262d,
    );
    this.deadlineFill = scene.add.rectangle(
      width / 2 - this.deadlineWidth / 2,
      deadlineY,
      0,
      10,
      0x7ee787,
    );
    this.deadlineFill.setOrigin(0, 0.5);

    this.root = scene.add.container(0, 0, [
      this.hpLabel,
      this.hpBg,
      this.hpFill,
      this.xpLabel,
      this.xpBg,
      this.xpFillBar,
      this.timeText,
      this.scoreText,
      this.deadlineBg,
      this.deadlineFill,
    ]);
    this.root.setScrollFactor(0).setDepth(20);
  }

  update(model: HudModel): void {
    const hpRatio = model.maxHp > 0 ? Phaser.Math.Clamp(model.hp / model.maxHp, 0, 1) : 0;
    this.hpFill.width = this.sideBarWidth * hpRatio;
    this.hpLabel.setText(`HP ${Math.max(0, Math.floor(model.hp))}/${model.maxHp}`);

    const xpRatio = Phaser.Math.Clamp(model.xpFill, 0, 1);
    this.xpFillBar.width = this.sideBarWidth * xpRatio;
    this.xpLabel.setText(`XP Lv${model.level}`);

    this.timeText.setText(String(Math.max(0, Math.ceil(model.timeLeft))));
    this.scoreText.setText(`Score ${Math.max(0, Math.floor(model.score))}`);
    this.deadlineFill.width = this.deadlineWidth * Phaser.Math.Clamp(model.deadlineFill, 0, 1);
  }

  destroy(): void {
    this.root.destroy(true);
  }
}
