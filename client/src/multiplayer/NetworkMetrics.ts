/**
 * Multiplayer net stats — RTT / snapshot rate / inbound.
 * Full DOM overlay is sandbox-only; CO-OP reads snapshot() for the HUD badge.
 */
import { getGameHost } from '../ui/domHost';

export interface ClientMetricsSnapshot {
  fps: number;
  frameMs: number;
  frameP95Ms: number;
  rttMs: number;
  jitterMs: number;
  snapshotHz: number;
  snapshotBytes: number;
  inboundKbps: number;
  bufferSize: number;
  underruns: number;
  entityCount: number;
  serverTickMs: number;
  serverTickP95Ms: number;
  eventLoopLagMs: number;
  roomsHint: string;
}

export type NetQuality = 'good' | 'ok' | 'bad';

export function netQualityFrom(rttMs: number, snapshotHz: number, jitterMs: number): NetQuality {
  if (rttMs <= 0 && snapshotHz <= 0) {
    return 'ok';
  }
  if (rttMs > 120 || snapshotHz < 18 || jitterMs > 40) {
    return 'bad';
  }
  if (rttMs > 60 || snapshotHz < 25 || jitterMs > 20) {
    return 'ok';
  }
  return 'good';
}

export class NetworkMetrics {
  private root: HTMLPreElement | null = null;
  private frameTimes: number[] = [];
  private lastFrameAt = 0;
  private rttMs = 0;
  private rttSamples: number[] = [];
  private snapshotsInWindow = 0;
  private windowStart = performance.now();
  private snapshotHz = 0;
  private snapshotBytes = 0;
  private underruns = 0;
  private entityCount = 0;
  private serverTickMs = 0;
  private serverTickP95Ms = 0;
  private eventLoopLagMs = 0;
  private roomsHint = '';
  private bytesIn = 0;
  private inboundKbps = 0;
  private lastDomMs = 0;
  private readonly showOverlay: boolean;

  constructor(opts?: { overlay?: boolean }) {
    this.showOverlay = Boolean(opts?.overlay);
    if (!this.showOverlay) {
      return;
    }
    this.root = document.createElement('pre');
    this.root.className = 'kb-mp-metrics';
    this.root.style.cssText = [
      'position:absolute',
      'left:8px',
      'top:8px',
      'z-index:40',
      'margin:0',
      'padding:8px 10px',
      'background:rgba(5,6,10,0.78)',
      'color:#39ff14',
      'font:11px/1.35 "Share Tech Mono", monospace',
      'pointer-events:none',
      'white-space:pre',
      'border:1px solid rgba(57,255,20,0.35)',
    ].join(';');
    getGameHost().appendChild(this.root);
  }

  noteFrame(nowMs: number): void {
    if (this.lastFrameAt > 0) {
      const dt = nowMs - this.lastFrameAt;
      this.frameTimes.push(dt);
      if (this.frameTimes.length > 120) {
        this.frameTimes.shift();
      }
    }
    this.lastFrameAt = nowMs;
  }

  noteSnapshot(bytes: number): void {
    this.snapshotsInWindow += 1;
    this.snapshotBytes = bytes;
    this.bytesIn += bytes;
    const now = performance.now();
    const elapsed = now - this.windowStart;
    if (elapsed >= 1000) {
      this.snapshotHz = (this.snapshotsInWindow * 1000) / elapsed;
      this.inboundKbps = (this.bytesIn * 8) / elapsed;
      this.snapshotsInWindow = 0;
      this.bytesIn = 0;
      this.windowStart = now;
    }
  }

  noteRtt(rttMs: number): void {
    this.rttMs = rttMs;
    this.rttSamples.push(rttMs);
    if (this.rttSamples.length > 64) {
      this.rttSamples.shift();
    }
  }

  noteUnderrun(): void {
    this.underruns += 1;
  }

  noteServerMetrics(input: {
    tickMs: number;
    tickP95Ms: number;
    snapshotBytes: number;
    entityCount: number;
    playerCount: number;
    eventLoopLagMs: number;
    roomId: string;
  }): void {
    this.serverTickMs = input.tickMs;
    this.serverTickP95Ms = input.tickP95Ms;
    this.snapshotBytes = input.snapshotBytes;
    this.entityCount = input.entityCount;
    this.eventLoopLagMs = input.eventLoopLagMs;
    this.roomsHint = `${input.roomId} p=${input.playerCount}`;
  }

  private jitter(): number {
    if (this.rttSamples.length < 2) {
      return 0;
    }
    let sum = 0;
    for (const v of this.rttSamples) {
      sum += v;
    }
    const mean = sum / this.rttSamples.length;
    let varSum = 0;
    for (const v of this.rttSamples) {
      const d = v - mean;
      varSum += d * d;
    }
    return Math.sqrt(varSum / this.rttSamples.length);
  }

  private p95(values: number[]): number {
    if (values.length === 0) {
      return 0;
    }
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]!;
  }

  snapshot(bufferSize: number): ClientMetricsSnapshot {
    const frameP95 = this.p95(this.frameTimes);
    const frameMs =
      this.frameTimes.length === 0
        ? 0
        : this.frameTimes[this.frameTimes.length - 1]!;
    const fps = frameMs > 0 ? 1000 / frameMs : 0;
    return {
      fps,
      frameMs,
      frameP95Ms: frameP95,
      rttMs: this.rttMs,
      jitterMs: this.jitter(),
      snapshotHz: this.snapshotHz,
      snapshotBytes: this.snapshotBytes,
      inboundKbps: this.inboundKbps,
      bufferSize,
      underruns: this.underruns,
      entityCount: this.entityCount,
      serverTickMs: this.serverTickMs,
      serverTickP95Ms: this.serverTickP95Ms,
      eventLoopLagMs: this.eventLoopLagMs,
      roomsHint: this.roomsHint,
    };
  }

  render(bufferSize: number): void {
    if (!this.root || !this.showOverlay) {
      return;
    }
    const now = performance.now();
    if (now - this.lastDomMs < 250) {
      return;
    }
    this.lastDomMs = now;
    const m = this.snapshot(bufferSize);
    this.root.textContent = [
      'MP METRICS',
      `FPS ${m.fps.toFixed(0)}  frame ${m.frameMs.toFixed(1)}ms p95 ${m.frameP95Ms.toFixed(1)}`,
      `RTT ${m.rttMs.toFixed(0)}ms  jitter ${m.jitterMs.toFixed(0)}ms`,
      `snap ${m.snapshotHz.toFixed(1)} Hz  ${m.snapshotBytes} B  ~${m.inboundKbps.toFixed(0)} kbps`,
      `buf ${m.bufferSize}  underrun ${m.underruns}`,
      `srv tick ${m.serverTickMs.toFixed(2)}ms p95 ${m.serverTickP95Ms.toFixed(2)}`,
      `lag ${m.eventLoopLagMs.toFixed(1)}ms  ents ${m.entityCount}`,
      `room ${m.roomsHint || '—'}`,
    ].join('\n');
  }

  destroy(): void {
    this.root?.remove();
    this.root = null;
  }
}
