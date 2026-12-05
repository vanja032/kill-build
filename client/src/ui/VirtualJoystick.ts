/**
 * VirtualJoystick — on-screen thumb stick (fixed base, floating knob).
 */
import Phaser from 'phaser';

export class VirtualJoystick {
  private readonly base: Phaser.GameObjects.Arc;
  private readonly knob: Phaser.GameObjects.Arc;
  private readonly hit: Phaser.GameObjects.Zone;
  private pointerId: number | null = null;
  private vectorX = 0;
  private vectorY = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly centerX: number,
    private readonly centerY: number,
    private readonly radius: number,
    private readonly deadZone: number,
  ) {
    this.base = scene.add
      .circle(centerX, centerY, radius, 0xffffff, 0.12)
      .setStrokeStyle(2, 0x9aa7b5, 0.55)
      .setScrollFactor(0)
      .setDepth(30);

    this.knob = scene.add
      .circle(centerX, centerY, radius * 0.38, 0x7ee787, 0.55)
      .setScrollFactor(0)
      .setDepth(31);

    this.hit = scene.add
      .zone(centerX, centerY, radius * 2.4, radius * 2.4)
      .setScrollFactor(0)
      .setDepth(32)
      .setInteractive();

    this.hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.pointerId !== null) {
        return;
      }
      this.pointerId = pointer.id;
      this.applyPointer(pointer.x, pointer.y);
    });

    scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.id !== this.pointerId) {
        return;
      }
      this.applyPointer(pointer.x, pointer.y);
    });

    const release = (pointer: Phaser.Input.Pointer) => {
      if (pointer.id !== this.pointerId) {
        return;
      }
      this.pointerId = null;
      this.vectorX = 0;
      this.vectorY = 0;
      this.knob.setPosition(this.centerX, this.centerY);
    };

    scene.input.on('pointerup', release);
    scene.input.on('pointerupoutside', release);
  }

  /** Unit vector of stick deflection, or (0,0) inside dead zone / released. */
  getVector(): { x: number; y: number } {
    return { x: this.vectorX, y: this.vectorY };
  }

  get active(): boolean {
    return this.pointerId !== null && (this.vectorX !== 0 || this.vectorY !== 0);
  }

  destroy(): void {
    this.base.destroy();
    this.knob.destroy();
    this.hit.destroy();
  }

  private applyPointer(x: number, y: number): void {
    const dx = x - this.centerX;
    const dy = y - this.centerY;
    const dist = Math.hypot(dx, dy);
    if (dist < this.deadZone) {
      this.vectorX = 0;
      this.vectorY = 0;
      this.knob.setPosition(this.centerX, this.centerY);
      return;
    }
    const clamped = Math.min(dist, this.radius);
    const nx = dx / dist;
    const ny = dy / dist;
    this.vectorX = nx * (clamped / this.radius);
    this.vectorY = ny * (clamped / this.radius);
    this.knob.setPosition(
      this.centerX + nx * clamped,
      this.centerY + ny * clamped,
    );
  }
}
