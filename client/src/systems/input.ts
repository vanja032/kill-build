/**
 * InputSystem — dual sticks + keyboard (D-017).
 * Left stick / arrows = aim (facing). Right stick / WASD = move.
 */
import Phaser from 'phaser';
import { TOUCH } from '../config/constants';
import { VirtualJoystick } from '../ui/VirtualJoystick';

export class InputSystem {
  private readonly moveStick: VirtualJoystick;
  private readonly aimStick: VirtualJoystick;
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

  constructor(scene: Phaser.Scene) {
    const { width, height } = scene.scale;
    const radius = TOUCH.stickRadius;
    const margin = TOUCH.stickMargin;

    this.aimStick = new VirtualJoystick(
      scene,
      margin + radius,
      height - margin - radius,
      radius,
      TOUCH.deadZone,
    );
    this.moveStick = new VirtualJoystick(
      scene,
      width - margin - radius,
      height - margin - radius,
      radius,
      TOUCH.deadZone,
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
    const stick = this.moveStick.getVector();
    if (stick.x !== 0 || stick.y !== 0) {
      return normalize(stick.x, stick.y);
    }
    return this.keyboardVector(this.wasd);
  }

  /**
   * Unit vector the character faces / shoots toward.
   * Keeps last facing when aim input is released.
   */
  getAimVector(): { x: number; y: number } {
    const stick = this.aimStick.getVector();
    if (stick.x !== 0 || stick.y !== 0) {
      const n = normalize(stick.x, stick.y);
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

  destroy(): void {
    this.moveStick.destroy();
    this.aimStick.destroy();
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
