/**
 * Timestamped snapshot ring — render samples from here, never from WS callbacks.
 * Render time is relative to the newest snapshot (no wall-clock sync required).
 */
import { MP_CONFIG, type WorldSnapshot } from '@kill-build/shared';

export class SnapshotBuffer {
  private snapshots: WorldSnapshot[] = [];
  /** Keep short — large rings retained enemy/projectile arrays and GC-hitched phones. */
  private readonly maxSize = 20;
  /** For RTT metrics only. */
  clockOffsetMs = 0;
  private offsetSamples = 0;
  private underrunCount = 0;

  clear(): void {
    this.snapshots = [];
  }

  push(snapshot: WorldSnapshot, _arrivalLocalMs: number): void {
    const last = this.snapshots[this.snapshots.length - 1];
    if (last && snapshot.tick <= last.tick) {
      return;
    }
    this.snapshots.push(snapshot);
    if (this.snapshots.length > this.maxSize) {
      this.snapshots.shift();
    }
  }

  applyPong(clientTimeMs: number, serverTimeMs: number, localNowMs: number): number {
    const rtt = Math.max(0, localNowMs - clientTimeMs);
    const oneWay = rtt * 0.5;
    const sample = serverTimeMs + oneWay - localNowMs;
    if (this.offsetSamples === 0) {
      this.clockOffsetMs = sample;
    } else {
      this.clockOffsetMs = this.clockOffsetMs * 0.85 + sample * 0.15;
    }
    this.offsetSamples += 1;
    return rtt;
  }

  /**
   * Interpolate behind the newest authoritative snapshot.
   * Avoids Date.now/performance.now mismatches between Node and browser.
   */
  sampleForRender(delayMs = MP_CONFIG.interpDelayMs): {
    from: WorldSnapshot;
    to: WorldSnapshot;
    t: number;
    underrun: boolean;
    renderServerTimeMs: number;
  } | null {
    if (this.snapshots.length === 0) {
      return null;
    }
    if (this.snapshots.length === 1) {
      const only = this.snapshots[0]!;
      this.underrunCount += 1;
      return {
        from: only,
        to: only,
        t: 0,
        underrun: true,
        renderServerTimeMs: only.serverTimeMs,
      };
    }

    const newest = this.snapshots[this.snapshots.length - 1]!;
    const renderTime = newest.serverTimeMs - delayMs;

    let hi = -1;
    for (let i = 0; i < this.snapshots.length; i += 1) {
      if (this.snapshots[i]!.serverTimeMs >= renderTime) {
        hi = i;
        break;
      }
    }

    if (hi <= 0) {
      const prev = this.snapshots[this.snapshots.length - 2]!;
      // Past the newest → hold (never extrapolate).
      if (hi === -1) {
        this.underrunCount += 1;
        return {
          from: prev,
          to: newest,
          t: 1,
          underrun: true,
          renderServerTimeMs: newest.serverTimeMs,
        };
      }
      // Before first sample in buffer.
      const first = this.snapshots[0]!;
      this.underrunCount += 1;
      return {
        from: first,
        to: first,
        t: 0,
        underrun: true,
        renderServerTimeMs: renderTime,
      };
    }

    const to = this.snapshots[hi]!;
    const from = this.snapshots[hi - 1]!;
    const span = Math.max(1, to.serverTimeMs - from.serverTimeMs);
    const t = Math.min(1, Math.max(0, (renderTime - from.serverTimeMs) / span));
    return { from, to, t, underrun: false, renderServerTimeMs: renderTime };
  }

  /** Newest snapshot for local-player immediate display. */
  get newest(): WorldSnapshot | null {
    return this.snapshots[this.snapshots.length - 1] ?? null;
  }

  /**
   * Every snapshot after `afterTick`, in tick order.
   * Gameplay deltas put spawns on a single tick — skipping those ticks leaves
   * server-side enemies with no client sprite (invisible contact kills).
   */
  snapshotsAfter(afterTick: number): WorldSnapshot[] {
    if (this.snapshots.length === 0) {
      return [];
    }
    const out: WorldSnapshot[] = [];
    for (const snap of this.snapshots) {
      if (snap.tick > afterTick) {
        out.push(snap);
      }
    }
    return out;
  }

  get delayMs(): number {
    return MP_CONFIG.interpDelayMs;
  }

  get size(): number {
    return this.snapshots.length;
  }

  get underruns(): number {
    return this.underrunCount;
  }
}
