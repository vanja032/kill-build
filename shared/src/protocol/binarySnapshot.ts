/**
 * Binary WORLD_SNAPSHOT / INITIAL_WORLD_STATE codec.
 * Control messages stay JSON; snapshots use this for lower bandwidth + parse cost.
 *
 * Layout (little-endian):
 *   u16 magic 0x4B42 ('KB')
 *   u8  version
 *   u8  msgKind  (1=WORLD_SNAPSHOT, 2=INITIAL_WORLD_STATE)
 *   u32 tick
 *   f64 serverTimeMs
 *   u8  roomState
 *   u16 deadlineFill×10000
 *   u16 timeLeft×100
 *   u8  playerCount
 *   …players…
 *   u16 sectionMask
 *   …optional sections…
 */
import type {
  RoomLifecycle,
  SnapshotCombatFx,
  SnapshotEnemy,
  SnapshotEnemyPose,
  SnapshotPlayer,
  SnapshotProjectile,
  WorldSnapshot,
} from './types.js';

export const SNAPSHOT_BIN_MAGIC = 0x4b42;
/** v4: enemy pose includes vx/vy for smooth client chase. */
export const SNAPSHOT_BIN_VERSION = 4;

export const SNAPSHOT_MSG_WORLD = 1;
export const SNAPSHOT_MSG_INITIAL = 2;

const SEC_ENEMIES = 1;
const SEC_ENEMY_SPAWNS = 2;
const SEC_ENEMY_DESPAWNS = 4;
const SEC_ENEMY_UPDATES = 8;
const SEC_PROJECTILES = 16;
const SEC_PROJ_SPAWNS = 32;
const SEC_PROJ_DESPAWNS = 64;
const SEC_COMBAT_FX = 128;
const SEC_MARKS = 256;
const SEC_POISON = 512;

const ROOM_STATE_TO_CODE: Record<RoomLifecycle, number> = {
  WAITING: 0,
  RUNNING: 1,
  COMPLETED: 2,
  FAILED: 3,
  DISPOSED: 4,
};

const CODE_TO_ROOM_STATE: RoomLifecycle[] = [
  'WAITING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'DISPOSED',
];

const POS_SCALE = 10;
const AIM_SCALE = 1000;

function clampI16(n: number): number {
  return Math.max(-32768, Math.min(32767, n | 0));
}

function qPos(n: number): number {
  return clampI16(Math.round(n * POS_SCALE));
}

function uPos(n: number): number {
  return n / POS_SCALE;
}

function qAim(n: number): number {
  return clampI16(Math.round(n * AIM_SCALE));
}

function uAim(n: number): number {
  return n / AIM_SCALE;
}

class BinWriter {
  private buf: Uint8Array;
  private view: DataView;
  private offset = 0;

  constructor(capacity = 8192) {
    this.buf = new Uint8Array(capacity);
    this.view = new DataView(this.buf.buffer);
  }

  private ensure(extra: number): void {
    if (this.offset + extra <= this.buf.length) {
      return;
    }
    let next = this.buf.length;
    while (next < this.offset + extra) {
      next *= 2;
    }
    const grown = new Uint8Array(next);
    grown.set(this.buf);
    this.buf = grown;
    this.view = new DataView(this.buf.buffer);
  }

  u8(v: number): void {
    this.ensure(1);
    this.view.setUint8(this.offset, v & 0xff);
    this.offset += 1;
  }

  u16(v: number): void {
    this.ensure(2);
    this.view.setUint16(this.offset, v & 0xffff, true);
    this.offset += 2;
  }

  u32(v: number): void {
    this.ensure(4);
    this.view.setUint32(this.offset, v >>> 0, true);
    this.offset += 4;
  }

  i16(v: number): void {
    this.ensure(2);
    this.view.setInt16(this.offset, clampI16(v), true);
    this.offset += 2;
  }

  f64(v: number): void {
    this.ensure(8);
    this.view.setFloat64(this.offset, v, true);
    this.offset += 8;
  }

  bytes(): Uint8Array {
    return this.buf.subarray(0, this.offset);
  }
}

class BinReader {
  private readonly view: DataView;
  private offset = 0;

  constructor(private readonly buf: Uint8Array) {
    this.view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  }

  get remaining(): number {
    return this.buf.byteLength - this.offset;
  }

  u8(): number {
    const v = this.view.getUint8(this.offset);
    this.offset += 1;
    return v;
  }

  u16(): number {
    const v = this.view.getUint16(this.offset, true);
    this.offset += 2;
    return v;
  }

  u32(): number {
    const v = this.view.getUint32(this.offset, true);
    this.offset += 4;
    return v;
  }

  i16(): number {
    const v = this.view.getInt16(this.offset, true);
    this.offset += 2;
    return v;
  }

  f64(): number {
    const v = this.view.getFloat64(this.offset, true);
    this.offset += 8;
    return v;
  }
}

function writePlayer(w: BinWriter, p: SnapshotPlayer): void {
  w.u16(p.id);
  w.i16(qPos(p.x));
  w.i16(qPos(p.y));
  w.i16(qPos(p.vx));
  w.i16(qPos(p.vy));
  w.i16(qAim(p.aimX));
  w.i16(qAim(p.aimY));
  w.u8(Math.max(0, Math.min(255, Math.round(p.hp))));
  w.u8(Math.max(0, Math.min(255, Math.round(p.maxHp ?? p.hp))));
  w.u8(p.flags & 0xff);
  w.u16(Math.max(0, Math.min(65535, p.kills | 0)));
  w.u8(Math.max(0, Math.min(255, p.level ?? 1)));
  w.u8(Math.max(0, Math.min(255, p.killsTowardLevel ?? 0)));
  w.u16(Math.max(0, Math.min(65535, p.respawnInMs | 0)));
  w.u16(Math.max(0, Math.min(65535, Math.round(p.moveSpeed ?? 262))));

  let extra = 0;
  if (typeof p.junieX === 'number' && typeof p.junieY === 'number') {
    extra |= 1;
  }
  if (p.agents && p.agents.length > 0) {
    extra |= 2;
  }
  if (typeof p.auraRadius === 'number' && p.auraRadius > 0) {
    extra |= 4;
  }
  if (typeof p.qodanaRadius === 'number' && p.qodanaRadius > 0) {
    extra |= 8;
  }
  if (typeof p.shield === 'number' && p.shield > 0) {
    extra |= 16;
  }
  w.u8(extra);
  if (extra & 1) {
    w.i16(qPos(p.junieX!));
    w.i16(qPos(p.junieY!));
  }
  if (extra & 2) {
    const agents = p.agents!;
    w.u8(Math.min(8, agents.length));
    for (let i = 0; i < Math.min(8, agents.length); i += 1) {
      w.i16(qPos(agents[i]!.x));
      w.i16(qPos(agents[i]!.y));
    }
  }
  if (extra & 4) {
    w.u16(Math.max(0, Math.min(65535, Math.round(p.auraRadius! * POS_SCALE))));
  }
  if (extra & 8) {
    w.u16(Math.max(0, Math.min(65535, Math.round(p.qodanaRadius! * POS_SCALE))));
  }
  if (extra & 16) {
    w.u8(Math.max(0, Math.min(255, Math.round(p.shield!))));
  }
}

function readPlayer(r: BinReader): SnapshotPlayer {
  const id = r.u16();
  const x = uPos(r.i16());
  const y = uPos(r.i16());
  const vx = uPos(r.i16());
  const vy = uPos(r.i16());
  const aimX = uAim(r.i16());
  const aimY = uAim(r.i16());
  const hp = r.u8();
  const maxHp = r.u8();
  const flags = r.u8();
  const kills = r.u16();
  const level = r.u8();
  const killsTowardLevel = r.u8();
  const respawnInMs = r.u16();
  const moveSpeed = r.u16();
  const extra = r.u8();
  const row: SnapshotPlayer = {
    id,
    x,
    y,
    vx,
    vy,
    aimX,
    aimY,
    hp,
    maxHp,
    flags,
    kills,
    level,
    killsTowardLevel,
    respawnInMs,
    moveSpeed,
  };
  if (extra & 1) {
    row.junieX = uPos(r.i16());
    row.junieY = uPos(r.i16());
  }
  if (extra & 2) {
    const n = r.u8();
    const agents: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < n; i += 1) {
      agents.push({ x: uPos(r.i16()), y: uPos(r.i16()) });
    }
    row.agents = agents;
  }
  if (extra & 4) {
    row.auraRadius = r.u16() / POS_SCALE;
  }
  if (extra & 8) {
    row.qodanaRadius = r.u16() / POS_SCALE;
  }
  if (extra & 16) {
    row.shield = r.u8();
  }
  return row;
}

function writeEnemyFull(w: BinWriter, e: SnapshotEnemy): void {
  w.u16(e.id);
  w.u8(e.type & 0xff);
  w.i16(qPos(e.x));
  w.i16(qPos(e.y));
  w.u8(Math.max(0, Math.min(255, e.hp | 0)));
  w.u8(Math.max(0, Math.min(255, e.maxHp ?? e.hp | 0)));
  w.u8(Math.max(0, Math.min(255, Math.round(e.radius ?? 12))));
  w.i16(qPos(e.vx ?? 0));
  w.i16(qPos(e.vy ?? 0));
}

function readEnemyFull(r: BinReader): SnapshotEnemy {
  return {
    id: r.u16(),
    type: r.u8(),
    x: uPos(r.i16()),
    y: uPos(r.i16()),
    hp: r.u8(),
    maxHp: r.u8(),
    radius: r.u8(),
    vx: uPos(r.i16()),
    vy: uPos(r.i16()),
  };
}

function writeEnemySpawn(w: BinWriter, e: SnapshotEnemy): void {
  w.u16(e.id);
  w.u8(e.type & 0xff);
  w.i16(qPos(e.x));
  w.i16(qPos(e.y));
  w.u8(Math.max(0, Math.min(255, e.hp | 0)));
  w.u8(Math.max(0, Math.min(255, e.maxHp ?? e.hp | 0)));
  w.u8(Math.max(0, Math.min(255, Math.round(e.radius ?? 12))));
}

function readEnemySpawn(r: BinReader): SnapshotEnemy {
  return {
    id: r.u16(),
    type: r.u8(),
    x: uPos(r.i16()),
    y: uPos(r.i16()),
    hp: r.u8(),
    maxHp: r.u8(),
    radius: r.u8(),
  };
}

function writeEnemyPose(w: BinWriter, e: SnapshotEnemyPose): void {
  w.u16(e.id);
  w.i16(qPos(e.x));
  w.i16(qPos(e.y));
  w.u8(Math.max(0, Math.min(255, e.hp | 0)));
  w.u8(Math.max(0, Math.min(255, e.maxHp ?? e.hp | 0)));
  w.u8(Math.max(0, Math.min(255, Math.round(e.radius ?? 12))));
  w.i16(qPos(e.vx ?? 0));
  w.i16(qPos(e.vy ?? 0));
}

function readEnemyPose(r: BinReader): SnapshotEnemyPose {
  return {
    id: r.u16(),
    x: uPos(r.i16()),
    y: uPos(r.i16()),
    hp: r.u8(),
    maxHp: r.u8(),
    radius: r.u8(),
    vx: uPos(r.i16()),
    vy: uPos(r.i16()),
  };
}

function writeProjectile(w: BinWriter, p: SnapshotProjectile): void {
  w.u16(p.id);
  w.u8(p.ownerId & 0xff);
  w.i16(qPos(p.x));
  w.i16(qPos(p.y));
  w.i16(qPos(p.vx));
  w.i16(qPos(p.vy));
}

function readProjectile(r: BinReader): SnapshotProjectile {
  return {
    id: r.u16(),
    ownerId: r.u8(),
    x: uPos(r.i16()),
    y: uPos(r.i16()),
    vx: uPos(r.i16()),
    vy: uPos(r.i16()),
  };
}

export type SnapshotBinaryKind = 'WORLD_SNAPSHOT' | 'INITIAL_WORLD_STATE';

export function encodeSnapshotMessage(
  kind: SnapshotBinaryKind,
  snapshot: WorldSnapshot,
): Uint8Array {
  const w = new BinWriter(4096);
  w.u16(SNAPSHOT_BIN_MAGIC);
  w.u8(SNAPSHOT_BIN_VERSION);
  w.u8(kind === 'INITIAL_WORLD_STATE' ? SNAPSHOT_MSG_INITIAL : SNAPSHOT_MSG_WORLD);
  w.u32(snapshot.tick >>> 0);
  w.f64(snapshot.serverTimeMs);
  w.u8(ROOM_STATE_TO_CODE[snapshot.roomState] ?? 0);
  w.u16(Math.max(0, Math.min(65535, Math.round(snapshot.deadlineFill * 10000))));
  w.u16(Math.max(0, Math.min(65535, Math.round(snapshot.timeLeft * 100))));

  const players = snapshot.players;
  w.u8(Math.min(255, players.length));
  for (const p of players) {
    writePlayer(w, p);
  }

  let mask = 0;
  if (snapshot.enemies && snapshot.enemies.length > 0) {
    mask |= SEC_ENEMIES;
  }
  if (snapshot.enemySpawns && snapshot.enemySpawns.length > 0) {
    mask |= SEC_ENEMY_SPAWNS;
  }
  if (snapshot.enemyDespawnIds && snapshot.enemyDespawnIds.length > 0) {
    mask |= SEC_ENEMY_DESPAWNS;
  }
  if (snapshot.enemyUpdates && snapshot.enemyUpdates.length > 0) {
    mask |= SEC_ENEMY_UPDATES;
  }
  if (snapshot.projectiles && snapshot.projectiles.length > 0) {
    mask |= SEC_PROJECTILES;
  }
  if (snapshot.projectileSpawns && snapshot.projectileSpawns.length > 0) {
    mask |= SEC_PROJ_SPAWNS;
  }
  if (snapshot.projectileDespawnIds && snapshot.projectileDespawnIds.length > 0) {
    mask |= SEC_PROJ_DESPAWNS;
  }
  if (snapshot.combatFx && snapshot.combatFx.length > 0) {
    mask |= SEC_COMBAT_FX;
  }
  if (snapshot.markedEnemyIds && snapshot.markedEnemyIds.length > 0) {
    mask |= SEC_MARKS;
  }
  if (snapshot.poisonedEnemyIds && snapshot.poisonedEnemyIds.length > 0) {
    mask |= SEC_POISON;
  }
  w.u16(mask);

  if (mask & SEC_ENEMIES) {
    const list = snapshot.enemies!;
    w.u16(list.length);
    for (const e of list) {
      writeEnemyFull(w, e);
    }
  }
  if (mask & SEC_ENEMY_SPAWNS) {
    const list = snapshot.enemySpawns!;
    w.u16(list.length);
    for (const e of list) {
      writeEnemySpawn(w, e);
    }
  }
  if (mask & SEC_ENEMY_DESPAWNS) {
    const list = snapshot.enemyDespawnIds!;
    w.u16(list.length);
    for (const id of list) {
      w.u16(id);
    }
  }
  if (mask & SEC_ENEMY_UPDATES) {
    const list = snapshot.enemyUpdates!;
    w.u16(list.length);
    for (const e of list) {
      writeEnemyPose(w, e);
    }
  }
  if (mask & SEC_PROJECTILES) {
    const list = snapshot.projectiles!;
    w.u16(list.length);
    for (const p of list) {
      writeProjectile(w, p);
    }
  }
  if (mask & SEC_PROJ_SPAWNS) {
    const list = snapshot.projectileSpawns!;
    w.u16(list.length);
    for (const p of list) {
      writeProjectile(w, p);
    }
  }
  if (mask & SEC_PROJ_DESPAWNS) {
    const list = snapshot.projectileDespawnIds!;
    w.u16(list.length);
    for (const id of list) {
      w.u16(id);
    }
  }
  if (mask & SEC_COMBAT_FX) {
    const list = snapshot.combatFx!;
    w.u8(Math.min(255, list.length));
    for (let i = 0; i < Math.min(255, list.length); i += 1) {
      const fx = list[i]!;
      w.u8(fx.kind & 0xff);
      w.i16(qPos(fx.x));
      w.i16(qPos(fx.y));
      w.u16(Math.max(0, Math.min(65535, Math.round(fx.radius))));
    }
  }
  if (mask & SEC_MARKS) {
    const list = snapshot.markedEnemyIds!;
    w.u8(Math.min(255, list.length));
    for (let i = 0; i < Math.min(255, list.length); i += 1) {
      w.u16(list[i]!);
    }
  }
  if (mask & SEC_POISON) {
    const list = snapshot.poisonedEnemyIds!;
    w.u8(Math.min(255, list.length));
    for (let i = 0; i < Math.min(255, list.length); i += 1) {
      w.u16(list[i]!);
    }
  }

  return w.bytes();
}

export function isSnapshotBinary(data: Uint8Array): boolean {
  if (data.byteLength < 4) {
    return false;
  }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return view.getUint16(0, true) === SNAPSHOT_BIN_MAGIC;
}

export function decodeSnapshotMessage(
  data: Uint8Array,
): { type: SnapshotBinaryKind; snapshot: WorldSnapshot } | null {
  if (!isSnapshotBinary(data)) {
    return null;
  }
  try {
    const r = new BinReader(data);
    r.u16(); // magic
    const ver = r.u8();
    if (ver !== SNAPSHOT_BIN_VERSION) {
      return null;
    }
    const kindCode = r.u8();
    const type: SnapshotBinaryKind =
      kindCode === SNAPSHOT_MSG_INITIAL ? 'INITIAL_WORLD_STATE' : 'WORLD_SNAPSHOT';
    const tick = r.u32();
    const serverTimeMs = r.f64();
    const roomCode = r.u8();
    const roomState = CODE_TO_ROOM_STATE[roomCode] ?? 'WAITING';
    const deadlineFill = r.u16() / 10000;
    const timeLeft = r.u16() / 100;
    const playerCount = r.u8();
    const players: SnapshotPlayer[] = [];
    for (let i = 0; i < playerCount; i += 1) {
      players.push(readPlayer(r));
    }
    const mask = r.u16();
    const snapshot: WorldSnapshot = {
      tick,
      serverTimeMs,
      roomState,
      deadlineFill,
      timeLeft,
      players,
    };
    if (mask & SEC_ENEMIES) {
      const n = r.u16();
      const enemies: SnapshotEnemy[] = [];
      for (let i = 0; i < n; i += 1) {
        enemies.push(readEnemyFull(r));
      }
      snapshot.enemies = enemies;
    }
    if (mask & SEC_ENEMY_SPAWNS) {
      const n = r.u16();
      const list: SnapshotEnemy[] = [];
      for (let i = 0; i < n; i += 1) {
        list.push(readEnemySpawn(r));
      }
      snapshot.enemySpawns = list;
    }
    if (mask & SEC_ENEMY_DESPAWNS) {
      const n = r.u16();
      const list: number[] = [];
      for (let i = 0; i < n; i += 1) {
        list.push(r.u16());
      }
      snapshot.enemyDespawnIds = list;
    }
    if (mask & SEC_ENEMY_UPDATES) {
      const n = r.u16();
      const list: SnapshotEnemyPose[] = [];
      for (let i = 0; i < n; i += 1) {
        list.push(readEnemyPose(r));
      }
      snapshot.enemyUpdates = list;
    }
    if (mask & SEC_PROJECTILES) {
      const n = r.u16();
      const list: SnapshotProjectile[] = [];
      for (let i = 0; i < n; i += 1) {
        list.push(readProjectile(r));
      }
      snapshot.projectiles = list;
    }
    if (mask & SEC_PROJ_SPAWNS) {
      const n = r.u16();
      const list: SnapshotProjectile[] = [];
      for (let i = 0; i < n; i += 1) {
        list.push(readProjectile(r));
      }
      snapshot.projectileSpawns = list;
    }
    if (mask & SEC_PROJ_DESPAWNS) {
      const n = r.u16();
      const list: number[] = [];
      for (let i = 0; i < n; i += 1) {
        list.push(r.u16());
      }
      snapshot.projectileDespawnIds = list;
    }
    if (mask & SEC_COMBAT_FX) {
      const n = r.u8();
      const list: SnapshotCombatFx[] = [];
      for (let i = 0; i < n; i += 1) {
        list.push({
          kind: r.u8(),
          x: uPos(r.i16()),
          y: uPos(r.i16()),
          radius: r.u16(),
        });
      }
      snapshot.combatFx = list;
    }
    if (mask & SEC_MARKS) {
      const n = r.u8();
      const list: number[] = [];
      for (let i = 0; i < n; i += 1) {
        list.push(r.u16());
      }
      snapshot.markedEnemyIds = list;
    }
    if (mask & SEC_POISON) {
      const n = r.u8();
      const list: number[] = [];
      for (let i = 0; i < n; i += 1) {
        list.push(r.u16());
      }
      snapshot.poisonedEnemyIds = list;
    }
    return { type, snapshot };
  } catch {
    return null;
  }
}
