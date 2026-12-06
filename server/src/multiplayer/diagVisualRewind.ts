/**
 * Live diagnostic: join gameplay, move then stop, measure enemy/player
 * spatial rewinds and hard-snap class jumps from snapshot stream.
 *
 * Usage: npx tsx src/multiplayer/diagVisualRewind.ts [seconds=25]
 */
import { decodeSnapshotMessage, isSnapshotBinary, type WorldSnapshot } from '@kill-build/shared';
import WebSocket from 'ws';

const seconds = Number(process.argv[2] ?? 25);
const url = process.env.MP_WS_URL ?? 'ws://127.0.0.1:3000/ws';

type Pose = { x: number; y: number; vx: number; vy: number };

function hypot(x: number, y: number): number {
  return Math.hypot(x, y);
}

/** Minimal copy of current client visual rules for enemies. */
class VisProbe {
  private enemies = new Map<number, Pose & { authX: number; authY: number }>();
  private lastTick = -1;
  hardSnaps = 0;
  backwardPulls = 0;
  largeJumps = 0;
  samples = 0;

  apply(snap: WorldSnapshot): void {
    if (snap.tick <= this.lastTick) {
      return;
    }
    this.lastTick = snap.tick;
    this.samples += 1;

    const updates = snap.enemyUpdates ?? snap.enemies ?? [];
    for (const e of updates) {
      const cur = this.enemies.get(e.id);
      const vx = e.vx ?? 0;
      const vy = e.vy ?? 0;
      if (!cur) {
        this.enemies.set(e.id, {
          x: e.x,
          y: e.y,
          vx,
          vy,
          authX: e.x,
          authY: e.y,
        });
        continue;
      }
      const prevX = cur.x;
      const prevY = cur.y;
      const err = hypot(e.x - cur.x, e.y - cur.y);
      cur.vx += (vx - cur.vx) * 0.35;
      cur.vy += (vy - cur.vy) * 0.35;
      cur.authX = e.x;
      cur.authY = e.y;
      if (err >= 160) {
        this.hardSnaps += 1;
        cur.x = e.x;
        cur.y = e.y;
        cur.vx = vx;
        cur.vy = vy;
      }
      // After integrate-only step between snaps (~33ms), measure if auth chase
      // would pull opposite to prior motion (legacy bug class).
      const stepDt = 1 / 30;
      cur.x += cur.vx * stepDt;
      cur.y += cur.vy * stepDt;
      const jump = hypot(cur.x - prevX, cur.y - prevY);
      if (jump > 40) {
        this.largeJumps += 1;
      }
      const moveX = cur.x - prevX;
      const moveY = cur.y - prevY;
      const toAuthX = e.x - cur.x;
      const toAuthY = e.y - cur.y;
      const spd = hypot(moveX, moveY);
      if (spd > 1 && hypot(toAuthX, toAuthY) > 8) {
        const along = (toAuthX * moveX + toAuthY * moveY) / spd;
        if (along < -8) {
          this.backwardPulls += 1;
        }
      }
    }
  }
}

async function main(): Promise<void> {
  const probe = new VisProbe();
  const playerTrail: Array<{ t: number; x: number; y: number }> = [];
  let playerRewinds = 0;
  let localId: number | null = null;
  let snapshots = 0;
  let bytes = 0;

  await new Promise<void>((resolve, reject) => {
    const ws = new WebSocket(url);
    let seq = 1;
    const started = Date.now();
    const stopAt = started + seconds * 1000;
    let phase: 'move' | 'stop' | 'move2' = 'move';
    let inputTimer: NodeJS.Timeout | null = null;

    ws.on('open', () => {
      ws.send(
        JSON.stringify({
          type: 'JOIN_ROOM',
          protocolVersion: 1,
          nickname: 'DiagBot',
          sandbox: { enabled: false, enemyCount: 0, projectileCount: 0 },
        }),
      );
      inputTimer = setInterval(() => {
        const elapsed = Date.now() - started;
        if (elapsed > seconds * 1000) {
          return;
        }
        if (elapsed > 8000 && elapsed <= 16000) {
          phase = 'stop';
        } else if (elapsed > 16000) {
          phase = 'move2';
        } else {
          phase = 'move';
        }
        const moving = phase !== 'stop';
        const angle = (Date.now() / 900) % (Math.PI * 2);
        ws.send(
          JSON.stringify({
            type: 'PLAYER_INPUT',
            seq: seq++,
            moveX: moving ? Math.cos(angle) : 0,
            moveY: moving ? Math.sin(angle) : 0,
            aimX: Math.cos(angle + 0.7),
            aimY: Math.sin(angle + 0.7),
            flags: 0,
          }),
        );
      }, 33);
    });

    ws.on('message', (raw) => {
      if (Buffer.isBuffer(raw) || raw instanceof ArrayBuffer) {
        const buf = Buffer.isBuffer(raw)
          ? new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength)
          : new Uint8Array(raw);
        bytes += buf.byteLength;
        if (!isSnapshotBinary(buf)) {
          return;
        }
        const decoded = decodeSnapshotMessage(buf);
        if (!decoded) {
          return;
        }
        snapshots += 1;
        const snap = decoded.snapshot;
        probe.apply(snap);
        const me =
          localId !== null
            ? snap.players.find((p) => p.id === localId)
            : snap.players[0];
        if (me) {
          if (localId === null) {
            localId = me.id;
          }
          const prev = playerTrail[playerTrail.length - 1];
          playerTrail.push({ t: snap.serverTimeMs, x: me.x, y: me.y });
          if (prev && phase === 'stop') {
            const d = hypot(me.x - prev.x, me.y - prev.y);
            // Idle auth should be ~still; jumps > 8px while we send zero move = bad.
            if (d > 8) {
              playerRewinds += 1;
            }
          }
        }
        return;
      }

      try {
        const msg = JSON.parse(raw.toString()) as { type: string; playerId?: number };
        if (msg.type === 'ROOM_JOINED' && typeof msg.playerId === 'number') {
          localId = msg.playerId;
          console.error('joined as', localId);
        }
        if (msg.type === 'ERROR') {
          console.error('server error', raw.toString());
        }
      } catch {
        // ignore
      }
    });

    ws.on('error', reject);
    const done = setInterval(() => {
      if (Date.now() < stopAt) {
        return;
      }
      clearInterval(done);
      if (inputTimer) {
        clearInterval(inputTimer);
      }
      try {
        ws.close();
      } catch {
        // ignore
      }
      resolve();
    }, 200);
  });

  const kbps = (bytes * 8) / (seconds * 1000);
  console.log(
    JSON.stringify(
      {
        seconds,
        snapshots,
        kbps: Math.round(kbps),
        enemyHardSnaps: probe.hardSnaps,
        enemyLargeJumps: probe.largeJumps,
        enemyBackwardPullSignals: probe.backwardPulls,
        playerIdleJumpsGt8px: playerRewinds,
        playerSamples: playerTrail.length,
        visualSamples: probe.samples,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
