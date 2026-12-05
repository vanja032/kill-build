/**
 * ControlsHint — tap/touch anywhere to dismiss (global pointer, not just dim hit-test).
 */
import Phaser from 'phaser';
import { NEON, NEON_HEX, neonMono, neonPixel } from '../config/theme';

export class ControlsHint {
  private readonly root: Phaser.GameObjects.Container;
  private readonly scene: Phaser.Scene;
  private dismissed = false;
  private readonly onPointer: (pointer: Phaser.Input.Pointer) => void;

  constructor(
    scene: Phaser.Scene,
    private readonly onDismiss: () => void,
  ) {
    this.scene = scene;
    const { width, height } = scene.scale;
    const box = Math.max(56, Math.min(100, Math.floor(Math.min(width, height) * 0.22)));
    const labelSize = Math.max(10, Math.min(14, Math.floor(width / 60)));
    const tipSize = Math.max(12, Math.min(16, Math.floor(width / 55)));

    const dim = scene.add
      .rectangle(width / 2, height / 2, width, height, NEON_HEX.bg, 0.78)
      .setScrollFactor(0)
      .setDepth(100);

    const divider = scene.add
      .rectangle(width / 2, height / 2, 2, height * 0.65, NEON_HEX.cyan, 0.5)
      .setOrigin(0.5)
      .setScrollFactor(0);

    const leftRing = scene.add
      .rectangle(width * 0.25, height * 0.48, box, box, NEON_HEX.bg, 0)
      .setStrokeStyle(3, NEON_HEX.lime, 0.95)
      .setScrollFactor(0);
    const leftInner = scene.add
      .rectangle(width * 0.25, height * 0.48, box * 0.32, box * 0.32, NEON_HEX.lime, 0.28)
      .setStrokeStyle(2, NEON_HEX.lime, 0.8)
      .setScrollFactor(0);

    const rightRing = scene.add
      .rectangle(width * 0.75, height * 0.48, box, box, NEON_HEX.bg, 0)
      .setStrokeStyle(3, NEON_HEX.cyan, 0.95)
      .setScrollFactor(0);
    const rightInner = scene.add
      .rectangle(width * 0.75, height * 0.48, box * 0.32, box * 0.32, NEON_HEX.cyan, 0.28)
      .setStrokeStyle(2, NEON_HEX.cyan, 0.8)
      .setScrollFactor(0);

    const leftLabel = scene.add
      .text(
        width * 0.25,
        height * 0.48 - box * 0.75,
        'LEFT\nMOVE',
        neonPixel(
          {
            fontSize: `${labelSize}px`,
            color: NEON.lime,
            align: 'center',
            lineSpacing: 8,
          },
          'lime',
        ),
      )
      .setOrigin(0.5)
      .setScrollFactor(0);

    const rightLabel = scene.add
      .text(
        width * 0.75,
        height * 0.48 - box * 0.75,
        'RIGHT\nAIM',
        neonPixel(
          {
            fontSize: `${labelSize}px`,
            color: NEON.cyan,
            align: 'center',
            lineSpacing: 8,
          },
          'cyan',
        ),
      )
      .setOrigin(0.5)
      .setScrollFactor(0);

    const tip = scene.add
      .text(
        width / 2,
        height * 0.86,
        'TOUCH A HALF, THEN DRAG — MOVE / AIM\nTAP ANYWHERE TO START',
        neonMono(
          {
            fontSize: `${tipSize}px`,
            color: NEON.ink,
            align: 'center',
            lineSpacing: 4,
          },
          'magenta',
        ),
      )
      .setOrigin(0.5)
      .setScrollFactor(0);

    this.root = scene.add.container(0, 0, [
      dim,
      divider,
      leftRing,
      leftInner,
      rightRing,
      rightInner,
      leftLabel,
      rightLabel,
      tip,
    ]);
    this.root.setScrollFactor(0).setDepth(100);

    // Global pointer — reliable on mobile (dim hit-test fails under force-landscape / SF0).
    this.onPointer = () => {
      this.dismiss();
    };
    scene.input.on('pointerdown', this.onPointer);

    scene.time.delayedCall(8000, () => {
      this.dismiss();
    });
  }

  dismiss(): void {
    if (this.dismissed) {
      return;
    }
    this.dismissed = true;
    this.scene.input.off('pointerdown', this.onPointer);
    this.root.destroy(true);
    this.onDismiss();
  }

  destroy(): void {
    if (!this.dismissed) {
      this.scene.input.off('pointerdown', this.onPointer);
      this.root.destroy(true);
      this.dismissed = true;
    }
  }
}
