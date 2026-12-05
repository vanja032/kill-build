/**
 * InputSystem — invisible half-screen pads + keyboard.
 * Left half / WASD = move. Right half / arrows = aim (facing).
 */
import Phaser from 'phaser';
import { TOUCH } from '../config/constants';
import { HalfScreenPad } from '../ui/HalfScreenPad';

export class InputSystem {
  private readonly movePad: HalfScreenPad;
  private readonly aimPad: HalfScreenPad;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasd: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  } | null = null;

  /** Last non-zero aim unit vector (default: face right). */
  private facingX = 1;
  private facingY = 0;

  constructor(private readonly scene: Phaser.Scene) {
    scene.input.addPointer(3);
    scene.input.setTopOnly(false);

    const { width, height } = scene.scale;
    const halfW = width / 2;

    this.movePad = new HalfScreenPad(
      scene,
      width * 0.25,
      height * 0.5,
      halfW,
      height,
      TOUCH.deadZone,
      TOUCH.maxRadius,
    );
    this.aimPad = new HalfScreenPad(
      scene,
      width * 0.75,
      height * 0.5,
      halfW,
      height,
      TOUCH.deadZone,
      TOUCH.maxRadius,
    );

    const keyboard = scene.input.keyboard;
    if (keyboard) {
      this.cursors = keyboard.createCursorKeys();
      this.wasd = keyboard.addKeys({
        up: Phaser.Input.Keyboard.KeyCodes.W,
        down: Phaser.Input.Keyboard.KeyCodes.S,
        left: Phaser.Input.Keyboard.KeyCodes.A,
        right: Phaser.Input.Keyboard.KeyCodes.D,
      }) as {
        up: Phaser.Input.Keyboard.Key;
        down: Phaser.Input.Keyboard.Key;
        left: Phaser.Input.Keyboard.Key;
        right: Phaser.Input.Keyboard.Key;
      };
    }
  }

  /** Unit vector for movement, or (0,0) when idle. */
  getMoveVector(): { x: number; y: number } {
    const pad = this.movePad.getVector();
    if (pad.x !== 0 || pad.y !== 0) {
      return normalize(pad.x, pad.y);
    }
    return this.keyboardVector(this.wasd);
  }

  /**
   * Unit vector the character faces / shoots toward.
   * Keeps last facing when aim input is released.
   */
  getAimVector(): { x: number; y: number } {
    const pad = this.aimPad.getVector();
    if (pad.x !== 0 || pad.y !== 0) {
      const n = normalize(pad.x, pad.y);
      this.facingX = n.x;
      this.facingY = n.y;
      return n;
    }

    const keys = this.keyboardVector(this.cursors);
    if (keys.x !== 0 || keys.y !== 0) {
      this.facingX = keys.x;
      this.facingY = keys.y;
      return keys;
    }

    return { x: this.facingX, y: this.facingY };
  }

  getFacingAngle(): number {
    const aim = this.getAimVector();
    return Math.atan2(aim.y, aim.x);
  }

  /** Keep half-pads covering the live viewport after Scale.RESIZE. */
  layout(): void {
    const { width, height } = this.scene.scale;
    const halfW = width / 2;
    this.movePad.layout(width * 0.25, height * 0.5, halfW, height);
    this.aimPad.layout(width * 0.75, height * 0.5, halfW, height);
  }

  /** Clear stuck fingers (fullscreen / orientation / lost ups). */
  resetPointers(): void {
    this.movePad.reset();
    this.aimPad.reset();
  }

  /** Disable pads while the controls overlay is up (prevents stealing the dismiss tap). */
  setPadsEnabled(enabled: boolean): void {
    this.movePad.setEnabled(enabled);
    this.aimPad.setEnabled(enabled);
  }

  destroy(): void {
    this.movePad.destroy();
    this.aimPad.destroy();
  }

  private keyboardVector(
    keys:
      | Phaser.Types.Input.Keyboard.CursorKeys
      | {
          up: Phaser.Input.Keyboard.Key;
          down: Phaser.Input.Keyboard.Key;
          left: Phaser.Input.Keyboard.Key;
          right: Phaser.Input.Keyboard.Key;
        }
      | null,
  ): { x: number; y: number } {
    if (!keys) {
      return { x: 0, y: 0 };
    }
    let x = 0;
    let y = 0;
    if (keys.left.isDown) {
      x -= 1;
    }
    if (keys.right.isDown) {
      x += 1;
    }
    if (keys.up.isDown) {
      y -= 1;
    }
    if (keys.down.isDown) {
      y += 1;
    }
    if (x === 0 && y === 0) {
      return { x: 0, y: 0 };
    }
    return normalize(x, y);
  }
}

function normalize(x: number, y: number): { x: number; y: number } {
  const len = Math.hypot(x, y);
  if (len === 0) {
    return { x: 0, y: 0 };
  }
  return { x: x / len, y: y / len };
}
