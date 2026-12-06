/**
 * Single shared scheduler for all rooms — fixed sim pulse, no per-room timers.
 */
import { MP_CONFIG } from '@kill-build/shared';
import type { RoomManager } from './RoomManager.js';

export class SimulationScheduler {
  private timer: NodeJS.Timeout | null = null;
  private lastPulseMs = 0;
  private expectedNextMs = 0;
  private running = false;

  constructor(private readonly rooms: RoomManager) {}

  start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    const intervalMs = 1000 / MP_CONFIG.simHz;
    this.lastPulseMs = performance.now();
    this.expectedNextMs = this.lastPulseMs + intervalMs;

    this.timer = setInterval(() => {
      const now = performance.now();
      const lag = Math.max(0, now - this.expectedNextMs);
      const dt = now - this.lastPulseMs;
      this.lastPulseMs = now;
      this.expectedNextMs += intervalMs;
      // Prevent spiral-of-death: if we fall far behind, resync schedule.
      if (lag > intervalMs * 3) {
        this.expectedNextMs = now + intervalMs;
      }

      // Use the same monotonic clock family as client performance.now() / PONG.
      for (const room of this.rooms.activeRooms()) {
        room.setEventLoopLag(lag);
        room.onSchedulerPulse(dt, now);
      }
    }, intervalMs);
  }

  stop(): void {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
