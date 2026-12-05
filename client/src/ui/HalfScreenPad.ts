/**
 * HalfScreenPad — finger-down origin stick; hysteresis + cancel to avoid stuck/jitter.
 */
import Phaser from 'phaser';

export class HalfScreenPad {
  private readonly scene: Phaser.Scene;
  private readonly hit: Phaser.GameObjects.Zone;
  private pointerId: number | null = null;
  private originX = 0;
  private originY = 0;
  private vectorX = 0;
  private vectorY = 0;
  private engaged = false;
  private enabled = true;

  private readonly onMove: (pointer: Phaser.Input.Pointer) => void;
  private readonly onUp: (pointer: Phaser.Input.Pointer) => void;

  constructor(
    scene: Phaser.Scene,
    centerX: number,
    centerY: number,
    halfWidth: number,
    screenHeight: number,
    private readonly deadZone: number,
    _maxRadius: number,
  ) {
    this.scene = scene;

    this.hit = scene.add
      .zone(centerX, centerY, halfWidth, screenHeight)
      .setScrollFactor(0)
      .setDepth(32)
      .setInteractive();

    this.hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.enabled) {
        return;
      }
      // Steal/replace a stuck capture after fullscreen / lost ups.
      if (this.pointerId !== null && this.pointerId !== pointer.id) {
        this.clearPointer();
      }
      if (this.pointerId !== null) {
        return;
      }
      this.pointerId = pointer.id;
      pointer.event?.preventDefault?.();
      this.originX = pointer.x;
      this.originY = pointer.y;
      this.engaged = false;
      this.applyPointer(pointer.x, pointer.y);
    });

    this.onMove = (pointer: Phaser.Input.Pointer) => {
      if (!this.enabled || pointer.id !== this.pointerId) {
        return;
      }
      pointer.event?.preventDefault?.();
      this.applyPointer(pointer.x, pointer.y);
    };

    this.onUp = (pointer: Phaser.Input.Pointer) => {
      if (pointer.id !== this.pointerId) {
        return;
      }
      this.clearPointer();
    };

    scene.input.on('pointermove', this.onMove);
    scene.input.on('pointerup', this.onUp);
    scene.input.on('pointerupoutside', this.onUp);
    scene.input.on('gameout', this.onGameOut);
    // Mobile often cancels gestures without a clean pointerup.
    scene.game.canvas.addEventListener('pointercancel', this.onDomCancel);
    scene.game.canvas.addEventListener('lostpointercapture', this.onDomCancel);
  }

  private readonly onGameOut = (): void => {
    this.clearPointer();
  };

  private readonly onDomCancel = (event: Event): void => {
    const pe = event as PointerEvent;
    if (typeof pe.pointerId === 'number' && this.pointerId !== null && pe.pointerId !== this.pointerId) {
      return;
    }
    this.clearPointer();
  };

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.clearPointer();
      this.hit.disableInteractive();
    } else {
      this.hit.setInteractive();
    }
  }

  /** Drop any active finger — call after fullscreen / resize so pads are never stuck. */
  reset(): void {
    this.clearPointer();
  }

  layout(centerX: number, centerY: number, halfWidth: number, screenHeight: number): void {
    this.clearPointer();
    this.hit.setPosition(centerX, centerY);
    this.hit.setSize(halfWidth, screenHeight);
    // Zone hit area can go stale after scale/fullscreen — force refresh.
    if (this.enabled) {
      this.hit.disableInteractive();
      this.hit.setInteractive(
        new Phaser.Geom.Rectangle(-halfWidth / 2, -screenHeight / 2, halfWidth, screenHeight),
        Phaser.Geom.Rectangle.Contains,
      );
    }
  }

  getVector(): { x: number; y: number } {
    return { x: this.vectorX, y: this.vectorY };
  }

  destroy(): void {
    this.scene.input.off('pointermove', this.onMove);
    this.scene.input.off('pointerup', this.onUp);
    this.scene.input.off('pointerupoutside', this.onUp);
    this.scene.input.off('gameout', this.onGameOut);
    this.scene.game.canvas.removeEventListener('pointercancel', this.onDomCancel);
    this.scene.game.canvas.removeEventListener('lostpointercapture', this.onDomCancel);
    this.hit.destroy();
  }

  private clearPointer(): void {
    this.pointerId = null;
    this.engaged = false;
    this.vectorX = 0;
    this.vectorY = 0;
  }

  private applyPointer(x: number, y: number): void {
    const dx = x - this.originX;
    const dy = y - this.originY;
    const dist = Math.hypot(dx, dy);
    // Hysteresis: harder to engage than to stay engaged — stops deadzone flicker.
    const enter = this.deadZone;
    const exit = this.deadZone * 0.45;
    if (!this.engaged) {
      if (dist < enter) {
        this.vectorX = 0;
        this.vectorY = 0;
        return;
      }
      this.engaged = true;
    } else if (dist < exit) {
      this.engaged = false;
      this.vectorX = 0;
      this.vectorY = 0;
      return;
    }
    this.vectorX = dx / dist;
    this.vectorY = dy / dist;
  }
}
