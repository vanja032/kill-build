/**
 * RunTimer — countdown for a booth run (pure logic, no Phaser).
 */
import { GAME } from '../config/constants';

export class RunTimer {
  private remainingSeconds: number;

  constructor(durationSeconds: number = GAME.durationSeconds) {
    this.remainingSeconds = durationSeconds;
  }

  update(deltaMs: number): void {
    if (this.remainingSeconds <= 0) {
      this.remainingSeconds = 0;
      return;
    }
    this.remainingSeconds = Math.max(0, this.remainingSeconds - deltaMs / 1000);
  }

  get timeLeft(): number {
    return this.remainingSeconds;
  }

  get isExpired(): boolean {
    return this.remainingSeconds <= 0;
  }

  reset(durationSeconds: number = GAME.durationSeconds): void {
    this.remainingSeconds = durationSeconds;
  }
}
