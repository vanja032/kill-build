/**
 * Simulated WebSocket clients for server load / networking tests.
 * Usage: npx tsx src/multiplayer/loadClients.ts [players=5] [enemies=300] [projectiles=300] [seconds=20]
 * Pass enemies=-1 for real gameplay spawn (no sandbox).
 */
import { decodeSnapshotMessage, isSnapshotBinary } from '@kill-build/shared';
import WebSocket from 'ws';

const players = Number(process.argv[2] ?? 5);
const enemies = Number(process.argv[3] ?? 300);
const projectiles = Number(process.argv[4] ?? 300);
const seconds = Number(process.argv[5] ?? 20);
const gameplay = enemies < 0;
const url = process.env.MP_WS_URL ?? 'ws://127.0.0.1:3000/ws';

interface Stats {
  snapshots: number;
  bytes: number;
  rtts: number[];
  errors: number;
  tickMs: number[];
  tickP95Ms: number[];
  snapshotBytes: number[];
  eventLoopLagMs: number[];
  maxBufferedHint: number;
}

async function runClient(index: number, stats: Stats): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const ws = new WebSocket(url);
    let seq = 1;
    let inputTimer: NodeJS.Timeout | null = null;
    let pingTimer: NodeJS.Timeout | null = null;
    const stopAt = Date.now() + seconds * 1000;

    ws.on('open', () => {
      ws.send(
        JSON.stringify({
          type: 'JOIN_ROOM',
          protocolVersion: 1,
          nickname: `Bot${index}`,
          sandbox: gameplay
            ? { enabled: false, enemyCount: 0, projectileCount: 0 }
            : { enabled: true, enemyCount: enemies, projectileCount: projectiles },
        }),
      );
      inputTimer = setInterval(() => {
        if (Date.now() >= stopAt) {
          return;
        }
        const angle = (Date.now() / 1000 + index) % (Math.PI * 2);
        ws.send(
          JSON.stringify({
            type: 'PLAYER_INPUT',
            seq: seq++,
            moveX: Math.cos(angle),
            moveY: Math.sin(angle),
            aimX: Math.cos(angle + 1),
            aimY: Math.sin(angle + 1),
            flags: 0,
          }),
        );
      }, 50);
      pingTimer = setInterval(() => {
        ws.send(JSON.stringify({ type: 'PING', clientTimeMs: performance.now() }));
      }, 1000);
    });

    ws.on('message', (raw) => {
      stats.maxBufferedHint = Math.max(stats.maxBufferedHint, ws.bufferedAmount);

      if (Buffer.isBuffer(raw) || raw instanceof ArrayBuffer) {
        const buf = Buffer.isBuffer(raw)
          ? new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength)
          : new Uint8Array(raw);
        stats.bytes += buf.byteLength;
        if (isSnapshotBinary(buf)) {
          const decoded = decodeSnapshotMessage(buf);
          if (decoded) {
            stats.snapshots += 1;
          } else {
            stats.errors += 1;
          }
          return;
        }
      }

      const text = raw.toString();
      stats.bytes += text.length;
      let msg: {
        type: string;
        clientTimeMs?: number;
        serverTimeMs?: number;
        tickMs?: number;
        tickP95Ms?: number;
        snapshotBytes?: number;
        eventLoopLagMs?: number;
      };
      try {
        msg = JSON.parse(text) as typeof msg;
      } catch {
        stats.errors += 1;
        return;
      }
      if (msg.type === 'WORLD_SNAPSHOT' || msg.type === 'INITIAL_WORLD_STATE') {
        stats.snapshots += 1;
      }
      if (msg.type === 'METRICS') {
        if (typeof msg.tickMs === 'number') {
          stats.tickMs.push(msg.tickMs);
        }
        if (typeof msg.tickP95Ms === 'number') {
          stats.tickP95Ms.push(msg.tickP95Ms);
        }
        if (typeof msg.snapshotBytes === 'number') {
          stats.snapshotBytes.push(msg.snapshotBytes);
        }
        if (typeof msg.eventLoopLagMs === 'number') {
          stats.eventLoopLagMs.push(msg.eventLoopLagMs);
        }
      }
      if (msg.type === 'PONG' && typeof msg.clientTimeMs === 'number') {
        stats.rtts.push(performance.now() - msg.clientTimeMs);
      }
      if (msg.type === 'ERROR') {
        stats.errors += 1;
      }
    });

    ws.on('error', (err) => {
      stats.errors += 1;
      reject(err);
    });

    const done = (): void => {
      if (inputTimer) {
        clearInterval(inputTimer);
      }
      if (pingTimer) {
        clearInterval(pingTimer);
      }
      try {
        ws.close();
      } catch {
        // ignore
      }
      resolve();
    };

    setTimeout(done, seconds * 1000 + 200);
  });
}

async function main(): Promise<void> {
  console.log(
    gameplay
      ? `Gameplay test: ${players} clients, ${seconds}s → ${url}`
      : `Load test: ${players} clients, enemies=${enemies}, projectiles=${projectiles}, ${seconds}s → ${url}`,
  );
  const stats: Stats = {
    snapshots: 0,
    bytes: 0,
    rtts: [],
    errors: 0,
    tickMs: [],
    tickP95Ms: [],
    snapshotBytes: [],
    eventLoopLagMs: [],
    maxBufferedHint: 0,
  };
  const start = performance.now();
  await Promise.all(
    Array.from({ length: players }, (_, i) => runClient(i, stats).catch(() => undefined)),
  );
  const elapsedSec = (performance.now() - start) / 1000;
  const rtts = [...stats.rtts].sort((a, b) => a - b);
  const p95 = rtts.length ? rtts[Math.floor(rtts.length * 0.95)]! : 0;
  const avgRtt = rtts.length ? rtts.reduce((a, b) => a + b, 0) / rtts.length : 0;
  const avg = (xs: number[]) =>
    xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
  const last = (xs: number[]) => (xs.length ? xs[xs.length - 1]! : 0);
  console.log(
    JSON.stringify(
      {
        mode: gameplay ? 'gameplay' : 'sandbox',
        players,
        enemies: gameplay ? 'real' : enemies,
        projectiles: gameplay ? 'real' : projectiles,
        elapsedSec: Number(elapsedSec.toFixed(2)),
        snapshots: stats.snapshots,
        snapshotHzApprox: Number((stats.snapshots / elapsedSec / players).toFixed(2)),
        totalMB: Number((stats.bytes / (1024 * 1024)).toFixed(2)),
        inboundKbpsApprox: Number(((stats.bytes * 8) / elapsedSec / 1000).toFixed(1)),
        avgRttMs: Number(avgRtt.toFixed(1)),
        p95RttMs: Number(p95.toFixed(1)),
        avgTickMs: Number(avg(stats.tickMs).toFixed(2)),
        lastTickP95Ms: Number(last(stats.tickP95Ms).toFixed(2)),
        avgSnapshotBytes: Number(avg(stats.snapshotBytes).toFixed(0)),
        avgEventLoopLagMs: Number(avg(stats.eventLoopLagMs).toFixed(2)),
        maxClientBufferedAmount: stats.maxBufferedHint,
        errors: stats.errors,
      },
      null,
      2,
    ),
  );
}

void main();
