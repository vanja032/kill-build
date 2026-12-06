/**
 * Authoritative room simulation — fixed timestep, no Phaser.
 * Gameplay: spawn/chase/combat. Sandbox: configurable fake load.
 */
import {
  MP_COMBAT,
  MP_CONFIG,
  MP_UPGRADE_TIMEOUT_MS,
  SpatialHashGrid,
  SPAWN_TUNING,
  defForType,
  deriveMpPowers,
  emptyMpPowers,
  ENEMY_TYPE_CODE,
  integratePlayerMotion,
  MP_MOTION_TUNING,
  killsRequiredForLevel,
  mpStatsFromPowers,
  normalize,
  pickEnemyType,
  pickMpUpgradeChoices,
  perimeterSlot,
  randomEdgePoint,
  spawnIntervalMs,
  type EnemyTypeId,
  type MpPowers,
  type MpUpgradeCard,
  type RoomLifecycle,
  type SandboxConfig,
  type SnapshotEnemy,
  type SnapshotCombatFx,
  type SnapshotEnemyPose,
  type SnapshotPlayer,
  type SnapshotProjectile,
  type WorldSnapshot,
} from '@kill-build/shared';

export interface SimPlayer {
  id: number;
  nickname: string;
  sessionToken: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  aimX: number;
  aimY: number;
  hp: number;
  maxHp: number;
  damage: number;
  fireRateMs: number;
  fireCooldownMs: number;
  contactCooldownMs: number;
  kills: number;
  level: number;
  killsTowardLevel: number;
  acquired: string[];
  powers: MpPowers;
  moveSpeed: number;
  pierce: number;
  pendingOffer: { choices: MpUpgradeCard[]; expiresAtMs: number } | null;
  overdriveUntilMs: number;
  overdriveReadyAtMs: number;
  junieAngle: number;
  junieFireCdMs: number;
  junieContactCdMs: number;
  airAgents: SimAirAgent[];
  auraAccMs: number;
  shield: number;
  regenAccMs: number;
  teamcityReadyAtMs: number;
  markedEnemyId: number;
  burstLeft: number;
  burstGapMs: number;
  moveX: number;
  moveY: number;
  lastInputSeq: number;
  connected: boolean;
  disconnectAt: number | null;
  dead: boolean;
  /** Sim clock when respawn is allowed (0 if alive). */
  respawnAtMs: number;
  /** No damage until this sim time (join / respawn grace). */
  invulnUntilMs: number;
  deaths: number;
}

export type SimLifeEvent =
  | {
      type: 'PLAYER_DIED';
      playerId: number;
      nickname: string;
      kills: number;
      score: number;
      respawnInMs: number;
    }
  | {
      type: 'PLAYER_RESPAWNED';
      playerId: number;
      x: number;
      y: number;
    };

export type SimUpgradeEvent =
  | {
      type: 'UPGRADE_AVAILABLE';
      playerId: number;
      level: number;
      choices: MpUpgradeCard[];
      expiresAtMs: number;
      serverTimeMs: number;
    }
  | {
      type: 'UPGRADE_ACQUIRED';
      playerId: number;
      upgradeId: string;
      level: number;
      acquired: string[];
    };

interface SimEnemy {
  id: number;
  type: EnemyTypeId;
  code: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  /** Sandbox orbit angle. */
  angle: number;
  /** ClientRequest heading. */
  heading: number;
  headingUntil: number;
  /** MemoryLeak growth accumulator (ms). */
  growthAcc: number;
  /** ProductionError fused. */
  fused: boolean;
  poisonUntilMs: number;
  poisonDps: number;
  poisonOwnerId: number;
  /** Ice-shove rebound window (server clock). */
  reboundUntilMs: number;
  shoveVx: number;
  shoveVy: number;
}

interface SimAirAgent {
  x: number;
  y: number;
  fireCdMs: number;
}

interface SimProjectile {
  id: number;
  ownerId: number;
  x: number;
  y: number;
  /** Position before this tick's integrate — swept hit tests against the segment. */
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  damage: number;
  pierceLeft: number;
  life: number;
  hitIds: Set<number>;
}

interface SandboxProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const BULLET_SPEED = 780;
/** Visual-sized; swept segment tests cover 30 Hz tunneling. */
const BULLET_RADIUS = 6;
const PLAYER_RADIUS = 18;
const CONTACT_COOLDOWN_MS = 500;
/** Wait for controls hint / phone settle before the opening wave. */
const OPENING_WAVE_DELAY_MS = 3200;
/** No damage after join / respawn so invisible rush kills cannot happen. */
const SPAWN_INVULN_MS = 4000;
const FILL_PER_KILL = 0.035;
const PLAYER_FIRE_MS = 305;
const PLAYER_DAMAGE = 1;

export class MatchSimulation {
  readonly worldWidth = MP_CONFIG.worldWidth;
  readonly worldHeight = MP_CONFIG.worldHeight;

  tick = 0;
  /** Monotonic sim clock for snapshot interpolation (not wall clock). */
  serverTimeMs = 0;
  state: RoomLifecycle = 'WAITING';
  deadlineFill = 0;
  timeLeft = 120;
  sandbox = false;
  elapsedMs = 0;

  private players = new Map<number, SimPlayer>();
  private nextPlayerId = 1;
  private enemies: SimEnemy[] = [];
  private projectiles: SimProjectile[] = [];
  private sandboxProjectiles: SandboxProjectile[] = [];
  /** Flushed into WORLD_SNAPSHOT deltas (gameplay). */
  private pendingProjSpawns: SnapshotProjectile[] = [];
  private pendingProjDespawns: number[] = [];
  private pendingEnemySpawns: SnapshotEnemy[] = [];
  private pendingEnemyDespawns: number[] = [];
  private pendingCombatFx: SnapshotCombatFx[] = [];
  private nextEnemyId = 1;
  private nextProjectileId = 1;
  private spawnAccMs = 0;
  private openingSeeded = false;
  private roomLevel = 1;
  private lifeEvents: SimLifeEvent[] = [];
  private upgradeEvents: SimUpgradeEvent[] = [];
  private readonly random: () => number;
  private readonly enemyGrid: SpatialHashGrid;
  private sandboxCfg: SandboxConfig = {
    enabled: false,
    enemyCount: 0,
    projectileCount: 0,
  };

  constructor(seed = Date.now()) {
    this.random = mulberry32(seed);
    this.enemyGrid = new SpatialHashGrid(128);
  }

  playerCount(): number {
    return this.players.size;
  }

  getPlayers(): SimPlayer[] {
    return [...this.players.values()];
  }

  getPlayer(id: number): SimPlayer | undefined {
    return this.players.get(id);
  }

  findBySession(token: string): SimPlayer | undefined {
    for (const p of this.players.values()) {
      if (p.sessionToken === token) {
        return p;
      }
    }
    return undefined;
  }

  addPlayer(nickname: string, sessionToken: string): SimPlayer {
    const id = this.nextPlayerId++;
    const spawnIndex = this.players.size;
    const player: SimPlayer = {
      id,
      nickname,
      sessionToken,
      x: this.worldWidth * 0.3 + (spawnIndex % 5) * 80,
      y: this.worldHeight * 0.5 + Math.floor(spawnIndex / 5) * 60,
      vx: 0,
      vy: 0,
      aimX: 1,
      aimY: 0,
      hp: 5,
      maxHp: 5,
      damage: PLAYER_DAMAGE,
      fireRateMs: PLAYER_FIRE_MS,
      fireCooldownMs: 250,
      contactCooldownMs: SPAWN_INVULN_MS,
      kills: 0,
      level: 1,
      killsTowardLevel: 0,
      acquired: [],
      powers: emptyMpPowers(),
      moveSpeed: 262,
      pierce: 0,
      pendingOffer: null,
      overdriveUntilMs: 0,
      overdriveReadyAtMs: 0,
      junieAngle: 0,
      junieFireCdMs: 0,
      junieContactCdMs: 0,
      airAgents: [],
      auraAccMs: 0,
      shield: 0,
      regenAccMs: 0,
      teamcityReadyAtMs: 0,
      markedEnemyId: 0,
      burstLeft: 0,
      burstGapMs: 0,
      moveX: 0,
      moveY: 0,
      lastInputSeq: 0,
      connected: true,
      disconnectAt: null,
      dead: false,
      respawnAtMs: 0,
      invulnUntilMs: this.serverTimeMs + SPAWN_INVULN_MS,
      deaths: 0,
    };
    this.players.set(id, player);
    if (this.state === 'WAITING') {
      this.state = 'RUNNING';
    }
    // Opening wave is delayed in step() so the controls hint / join settle can finish.
    return player;
  }

  markDisconnected(playerId: number, nowMs: number): void {
    const p = this.players.get(playerId);
    if (!p) {
      return;
    }
    p.connected = false;
    p.disconnectAt = nowMs;
    p.moveX = 0;
    p.moveY = 0;
  }

  reconnect(playerId: number): void {
    const p = this.players.get(playerId);
    if (!p) {
      return;
    }
    p.connected = true;
    p.disconnectAt = null;
  }

  removePlayer(playerId: number): void {
    this.players.delete(playerId);
  }

  applyInput(
    playerId: number,
    seq: number,
    moveX: number,
    moveY: number,
    aimX: number,
    aimY: number,
  ): void {
    const p = this.players.get(playerId);
    if (!p || !p.connected || p.dead) {
      return;
    }
    if (seq <= p.lastInputSeq) {
      return;
    }
    p.lastInputSeq = seq;
    const move = normalize(moveX, moveY);
    p.moveX = move.x;
    p.moveY = move.y;
    const aim = normalize(aimX, aimY);
    if (aim.x !== 0 || aim.y !== 0) {
      p.aimX = aim.x;
      p.aimY = aim.y;
    }
  }

  configureSandbox(cfg: SandboxConfig): void {
    this.sandbox = cfg.enabled;
    this.sandboxCfg = {
      enabled: cfg.enabled,
      enemyCount: Math.max(0, Math.min(2000, Math.floor(cfg.enemyCount))),
      projectileCount: Math.max(0, Math.min(2000, Math.floor(cfg.projectileCount))),
      simHz: cfg.simHz,
      snapshotHz: cfg.snapshotHz,
    };
    if (cfg.enabled) {
      this.projectiles = [];
      this.pendingProjSpawns = [];
      this.pendingProjDespawns = [];
      this.pendingEnemySpawns = [];
      this.pendingEnemyDespawns = [];
      this.rebuildSandboxEntities();
    } else {
      this.sandboxProjectiles = [];
      this.enemies = [];
      this.pendingEnemySpawns = [];
      this.pendingEnemyDespawns = [];
      this.openingSeeded = false;
    }
  }

  /** Drop the projectile farthest from any living player (keeps near-miss shots alive). */
  private dropFarthestProjectile(): void {
    if (this.projectiles.length === 0) {
      return;
    }
    let dropIdx = 0;
    let best = -1;
    for (let i = 0; i < this.projectiles.length; i += 1) {
      const b = this.projectiles[i]!;
      let nearest = Number.POSITIVE_INFINITY;
      for (const p of this.players.values()) {
        if (!p.connected || p.dead) {
          continue;
        }
        const d2 = (b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y);
        if (d2 < nearest) {
          nearest = d2;
        }
      }
      if (nearest > best) {
        best = nearest;
        dropIdx = i;
      }
    }
    const dropped = this.projectiles.splice(dropIdx, 1)[0];
    if (dropped) {
      this.noteProjectileDespawn(dropped.id);
    }
  }

  private spawnProjectile(
    init: Omit<SimProjectile, 'id' | 'hitIds' | 'prevX' | 'prevY'> & { hitIds?: Set<number> },
  ): void {
    while (this.projectiles.length >= MP_CONFIG.softProjectileCap) {
      this.dropFarthestProjectile();
    }
    const b: SimProjectile = {
      id: this.nextProjectileId++,
      ownerId: init.ownerId,
      x: init.x,
      y: init.y,
      prevX: init.x,
      prevY: init.y,
      vx: init.vx,
      vy: init.vy,
      damage: init.damage,
      pierceLeft: init.pierceLeft,
      life: init.life,
      hitIds: init.hitIds ?? new Set(),
    };
    this.projectiles.push(b);
    this.noteProjectileSpawn(b);
  }

  private noteProjectileSpawn(b: SimProjectile): void {
    const di = this.pendingProjDespawns.indexOf(b.id);
    if (di >= 0) {
      this.pendingProjDespawns.splice(di, 1);
    }
    this.pendingProjSpawns.push({
      id: b.id,
      ownerId: b.ownerId,
      x: Math.round(b.x * 10) / 10,
      y: Math.round(b.y * 10) / 10,
      vx: Math.round(b.vx * 10) / 10,
      vy: Math.round(b.vy * 10) / 10,
    });
  }

  private noteProjectileDespawn(id: number): void {
    const si = this.pendingProjSpawns.findIndex((s) => s.id === id);
    if (si >= 0) {
      this.pendingProjSpawns.splice(si, 1);
      return;
    }
    this.pendingProjDespawns.push(id);
  }

  private rebuildSandboxEntities(): void {
    const { enemyCount, projectileCount, enabled } = this.sandboxCfg;
    if (!enabled) {
      this.enemies = [];
      this.sandboxProjectiles = [];
      return;
    }

    while (this.enemies.length < enemyCount) {
      this.enemies.push(this.makeSandboxEnemy());
    }
    if (this.enemies.length > enemyCount) {
      this.enemies.length = enemyCount;
    }

    while (this.sandboxProjectiles.length < projectileCount) {
      const id = this.nextProjectileId++;
      const angle = this.random() * Math.PI * 2;
      const speed = 200 + this.random() * 400;
      this.sandboxProjectiles.push({
        id,
        x: this.random() * this.worldWidth,
        y: this.random() * this.worldHeight,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 2 + this.random() * 3,
      });
    }
    if (this.sandboxProjectiles.length > projectileCount) {
      this.sandboxProjectiles.length = projectileCount;
    }
  }

  private makeSandboxEnemy(): SimEnemy {
      const code = Math.floor(this.random() * 7);
    const types: EnemyTypeId[] = [
      'bug',
      'techDebt',
      'criticalBug',
      'memoryLeak',
      'productionError',
      'clientRequest',
      'scopeCreep',
    ];
    const type = types[code]!;
    const def = defForType(type);
    return {
      id: this.nextEnemyId++,
      type,
      code: def.code,
      x: 100 + this.random() * (this.worldWidth - 200),
      y: 100 + this.random() * (this.worldHeight - 200),
      vx: 0,
      vy: 0,
      hp: def.hp,
      maxHp: def.hp,
      speed: 40 + this.random() * 80,
      damage: def.damage,
      radius: def.radius,
      angle: this.random() * Math.PI * 2,
      heading: 0,
      headingUntil: 0,
      growthAcc: 0,
      fused: false,
      poisonUntilMs: 0,
      poisonDps: 0,
      poisonOwnerId: 0,
      reboundUntilMs: 0,
      shoveVx: 0,
      shoveVy: 0,
    };
  }

  private seedOpeningWave(): void {
    const total = SPAWN_TUNING.seedBugs + SPAWN_TUNING.seedTechDebt;
    const phase = this.random() * Math.PI * 2;
    let slot = 0;
    for (let i = 0; i < SPAWN_TUNING.seedBugs; i += 1) {
      const pos = perimeterSlot(this.worldWidth, this.worldHeight, phase, slot, total);
      slot += 1;
      this.spawnEnemyAt('bug', pos.x, pos.y);
    }
    for (let i = 0; i < SPAWN_TUNING.seedTechDebt; i += 1) {
      const pos = perimeterSlot(this.worldWidth, this.worldHeight, phase, slot, total);
      slot += 1;
      this.spawnEnemyAt('techDebt', pos.x, pos.y);
    }
  }

  private liveEnemyCap(): number {
    return Math.min(SPAWN_TUNING.maxLive, MP_CONFIG.softEnemyCap);
  }

  private spawnEnemyAt(type: EnemyTypeId, x: number, y: number): SimEnemy | null {
    if (this.enemies.length >= this.liveEnemyCap()) {
      return null;
    }
    const def = defForType(type);
    const enemy: SimEnemy = {
      id: this.nextEnemyId++,
      type,
      code: ENEMY_TYPE_CODE[type],
      x,
      y,
      vx: 0,
      vy: 0,
      hp: def.hp,
      maxHp: def.hp,
      speed: def.speed,
      damage: def.damage,
      radius: def.radius,
      angle: 0,
      heading: this.random() * Math.PI * 2,
      headingUntil: 0,
      growthAcc: 0,
      fused: false,
      poisonUntilMs: 0,
      poisonDps: 0,
      poisonOwnerId: 0,
      reboundUntilMs: 0,
      shoveVx: 0,
      shoveVy: 0,
    };
    this.enemies.push(enemy);
    this.noteEnemySpawn(enemy);
    return enemy;
  }

  private noteEnemySpawn(e: SimEnemy): void {
    const di = this.pendingEnemyDespawns.indexOf(e.id);
    if (di >= 0) {
      this.pendingEnemyDespawns.splice(di, 1);
    }
    const q1 = (n: number) => Math.round(n * 10) / 10;
    this.pendingEnemySpawns.push({
      id: e.id,
      type: e.code,
      x: q1(e.x),
      y: q1(e.y),
      hp: Math.max(0, Math.ceil(e.hp)),
      maxHp: Math.max(0, Math.ceil(e.maxHp)),
      radius: Math.round(e.radius),
    });
  }

  private noteEnemyDespawn(id: number): void {
    const si = this.pendingEnemySpawns.findIndex((s) => s.id === id);
    if (si >= 0) {
      this.pendingEnemySpawns.splice(si, 1);
      return;
    }
    this.pendingEnemyDespawns.push(id);
  }

  private trySpawnGameplay(dtMs: number): void {
    if (!this.openingSeeded) {
      return;
    }
    if (this.enemies.length >= this.liveEnemyCap()) {
      return;
    }
    this.spawnAccMs += dtMs;
    const interval = spawnIntervalMs(this.roomLevel, this.elapsedMs);
    while (
      this.spawnAccMs >= interval &&
      this.enemies.length < this.liveEnemyCap()
    ) {
      this.spawnAccMs -= interval;
      const type = pickEnemyType(this.roomLevel, this.random);
      let pos = randomEdgePoint(this.worldWidth, this.worldHeight, this.random);
      for (let tryN = 0; tryN < 10; tryN += 1) {
        const ok = this.enemies.every((e) => {
          const dx = e.x - pos.x;
          const dy = e.y - pos.y;
          return dx * dx + dy * dy >= SPAWN_TUNING.minSeparation ** 2;
        });
        if (ok) {
          break;
        }
        pos = randomEdgePoint(this.worldWidth, this.worldHeight, this.random);
      }
      this.spawnEnemyAt(type, pos.x, pos.y);
    }
  }

  step(dtSec: number, _nowMs: number): void {
    this.tick += 1;
    const dtMs = dtSec * 1000;
    this.serverTimeMs += dtMs;

    if (this.state !== 'RUNNING' && this.state !== 'WAITING') {
      return;
    }

    if (!this.sandbox && this.state === 'RUNNING') {
      this.elapsedMs += dtMs;
      this.timeLeft = Math.max(0, this.timeLeft - dtSec);
      if (!this.openingSeeded && this.elapsedMs >= OPENING_WAVE_DELAY_MS) {
        this.seedOpeningWave();
        this.openingSeeded = true;
      }
    }

    for (const p of this.players.values()) {
      if (!p.connected || p.dead) {
        continue;
      }
      p.fireCooldownMs = Math.max(0, p.fireCooldownMs - dtMs);
      p.contactCooldownMs = Math.max(0, p.contactCooldownMs - dtMs);
      this.tickOverdrive(p);
      const fireMs = this.effectiveFireRateMs(p);
      if (p.fireCooldownMs > fireMs) {
        p.fireCooldownMs = fireMs;
      }
      const holding = Math.hypot(p.moveX, p.moveY) > 0.05;
      const next = integratePlayerMotion(
        { x: p.x, y: p.y, vx: p.vx, vy: p.vy },
        holding ? p.moveX : 0,
        holding ? p.moveY : 0,
        dtSec,
        {
          ...MP_MOTION_TUNING,
          worldWidth: this.worldWidth,
          worldHeight: this.worldHeight,
          moveSpeed: p.moveSpeed,
        },
      );
      p.x = next.x;
      p.y = next.y;
      // Idle must be rock-still — residual vx was enough to walk auth samples.
      if (!holding) {
        p.vx = 0;
        p.vy = 0;
        p.moveX = 0;
        p.moveY = 0;
      } else {
        p.vx = next.vx;
        p.vy = next.vy;
      }
    }

    if (this.sandbox) {
      this.stepSandbox(dtSec);
      return;
    }

    this.trySpawnGameplay(dtMs);
    this.stepGameplayEnemies(dtSec, dtMs);
    this.stepGameplayCombat(dtSec, dtMs);
    this.stepJunie(dtSec, dtMs);
    this.stepAirAgents(dtSec, dtMs);
    this.stepAuras(dtMs);
    this.stepPoison(dtSec);
    this.stepRegen(dtMs);
    this.stepTeamcityPulses();
    this.updateYoutrackMarks();
    this.rebuildEnemyGrid();
    this.resolveContactDamage();
    this.resolveBulletHits();
    this.cullProjectiles();
    this.autoRespawnReadyPlayers();
    this.expireUpgradeOffers();
    this.updateRoomLevel();
    this.checkMatchEnd();
  }

  /** Server-driven revive when cooldown elapses (do not depend on client timing). */
  private autoRespawnReadyPlayers(): void {
    for (const p of this.players.values()) {
      if (p.dead && p.connected && this.serverTimeMs >= p.respawnAtMs) {
        this.tryRespawn(p.id);
      }
    }
  }

  private stepSandbox(dtSec: number): void {
    for (const e of this.enemies) {
      e.angle += dtSec * 0.4;
      e.vx = Math.cos(e.angle) * e.speed;
      e.vy = Math.sin(e.angle) * e.speed;
      e.x += e.vx * dtSec;
      e.y += e.vy * dtSec;
      if (e.x < 40 || e.x > this.worldWidth - 40) {
        e.angle = Math.PI - e.angle;
        e.x = Math.max(40, Math.min(this.worldWidth - 40, e.x));
      }
      if (e.y < 40 || e.y > this.worldHeight - 40) {
        e.angle = -e.angle;
        e.y = Math.max(40, Math.min(this.worldHeight - 40, e.y));
      }
    }

    for (const b of this.sandboxProjectiles) {
      b.x += b.vx * dtSec;
      b.y += b.vy * dtSec;
      b.life -= dtSec;
      if (b.x < 0 || b.x > this.worldWidth || b.y < 0 || b.y > this.worldHeight || b.life <= 0) {
        const angle = this.random() * Math.PI * 2;
        const speed = 200 + this.random() * 400;
        b.x = this.random() * this.worldWidth;
        b.y = this.random() * this.worldHeight;
        b.vx = Math.cos(angle) * speed;
        b.vy = Math.sin(angle) * speed;
        b.life = 2 + this.random() * 3;
      }
    }
  }

  private nearestPlayer(x: number, y: number): SimPlayer | null {
    let best: SimPlayer | null = null;
    let bestD = Infinity;
    for (const p of this.players.values()) {
      if (!p.connected || p.dead) {
        continue;
      }
      const dx = p.x - x;
      const dy = p.y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  private stepGameplayEnemies(dtSec: number, dtMs: number): void {
    for (const e of this.enemies) {
      if (e.type === 'memoryLeak') {
        e.growthAcc += dtMs;
        if (e.growthAcc >= 2500) {
          e.growthAcc = 0;
          e.maxHp += 1;
          e.hp += 1;
          e.speed = Math.min(160, e.speed + 8);
          e.radius = Math.min(36, e.radius + 2);
        }
      }

      if (e.type === 'productionError') {
        const target = this.nearestPlayer(e.x, e.y);
        if (target) {
          const dx = target.x - e.x;
          const dy = target.y - e.y;
          if (dx * dx + dy * dy < 70 * 70) {
            e.fused = true;
          }
        }
      }

      if (e.type === 'clientRequest') {
        e.headingUntil -= dtMs;
        if (e.headingUntil <= 0) {
          e.heading = this.random() * Math.PI * 2;
          e.headingUntil = 400 + this.random() * 700;
        }
        const target = this.nearestPlayer(e.x, e.y);
        let vx = Math.cos(e.heading) * e.speed;
        let vy = Math.sin(e.heading) * e.speed;
        if (target) {
          const ang = Math.atan2(target.y - e.y, target.x - e.x);
          vx = vx * 0.45 + Math.cos(ang) * e.speed * 0.55;
          vy = vy * 0.45 + Math.sin(ang) * e.speed * 0.55;
        }
        e.vx = vx;
        e.vy = vy;
      } else {
        const target = this.nearestPlayer(e.x, e.y);
        if (target) {
          const ang = Math.atan2(target.y - e.y, target.x - e.x);
          e.vx = Math.cos(ang) * e.speed;
          e.vy = Math.sin(ang) * e.speed;
        } else {
          e.vx = 0;
          e.vy = 0;
        }
      }

      e.x += e.vx * dtSec;
      e.y += e.vy * dtSec;
      e.x = Math.max(e.radius, Math.min(this.worldWidth - e.radius, e.x));
      e.y = Math.max(e.radius, Math.min(this.worldHeight - e.radius, e.y));
    }

    // ProductionError fuse → AoE then remove
    const remaining: SimEnemy[] = [];
    for (const e of this.enemies) {
      if (e.type === 'productionError' && e.fused) {
        this.pushCombatFx(2, e.x, e.y, 110);
        for (const p of this.players.values()) {
          if (!p.connected || p.dead) {
            continue;
          }
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          if (dx * dx + dy * dy <= 110 * 110) {
            this.damagePlayer(p, e.damage + 1);
          }
        }
        this.noteEnemyDespawn(e.id);
        continue;
      }
      remaining.push(e);
    }
    this.enemies = remaining;
  }

  private stepGameplayCombat(_dtSec: number, dtMs: number): void {
    for (const p of this.players.values()) {
      if (!p.connected || p.dead) {
        continue;
      }
      if (p.burstGapMs > 0) {
        p.burstGapMs = Math.max(0, p.burstGapMs - dtMs);
      }
      if (p.burstLeft > 0 && p.burstGapMs <= 0) {
        this.firePlayerVolley(p);
        p.burstLeft -= 1;
        p.burstGapMs = p.burstLeft > 0 ? MP_COMBAT.burstGapMs * p.powers.cooldownMul : 0;
        continue;
      }
      if (p.fireCooldownMs > 0) {
        continue;
      }
      const aimLen = Math.hypot(p.aimX, p.aimY);
      if (aimLen < 0.001) {
        continue;
      }
      p.fireCooldownMs = this.effectiveFireRateMs(p);
      const burst = Math.max(1, p.powers.burstCount);
      this.firePlayerVolley(p);
      if (burst > 1) {
        p.burstLeft = burst - 1;
        p.burstGapMs = MP_COMBAT.burstGapMs * p.powers.cooldownMul;
      }
    }

    for (const b of this.projectiles) {
      b.prevX = b.x;
      b.prevY = b.y;
      b.x += b.vx * _dtSec;
      b.y += b.vy * _dtSec;
      b.life -= _dtSec;
    }
  }

  private firePlayerVolley(p: SimPlayer): void {
    const aimLen = Math.hypot(p.aimX, p.aimY) || 1;
    const baseAng = Math.atan2(p.aimY / aimLen, p.aimX / aimLen);
    const dirs = Math.max(1, p.powers.multidir);
    const parallels = 1 + Math.max(0, p.powers.parallelExtra);
    const muzzle = PLAYER_RADIUS * 2;

    for (let d = 0; d < dirs; d += 1) {
      const ang = baseAng + (dirs === 1 ? 0 : (Math.PI * 2 * d) / dirs);
      const nx = Math.cos(ang);
      const ny = Math.sin(ang);
      for (let s = 0; s < parallels; s += 1) {
        const spread = parallels === 1 ? 0 : (s - (parallels - 1) / 2) * 0.08;
        const snx = Math.cos(ang + spread);
        const sny = Math.sin(ang + spread);
        let dmg = p.damage;
        if (p.powers.critChance > 0 && this.random() < p.powers.critChance) {
          dmg *= p.powers.critMult;
        }
        this.spawnProjectile({
          ownerId: p.id,
          x: p.x + nx * muzzle,
          y: p.y + ny * muzzle,
          vx: snx * BULLET_SPEED + p.vx,
          vy: sny * BULLET_SPEED + p.vy,
          damage: dmg,
          pierceLeft: p.pierce,
          life: 2.2,
        });
      }
    }
  }

  private effectiveFireRateMs(p: SimPlayer): number {
    if (p.powers.overdrive && this.serverTimeMs < p.overdriveUntilMs) {
      return Math.max(60, Math.round(p.fireRateMs * MP_COMBAT.overdriveFireFactor));
    }
    return p.fireRateMs;
  }

  private tickOverdrive(p: SimPlayer): void {
    if (!p.powers.overdrive || p.dead || !p.connected) {
      return;
    }
    if (this.serverTimeMs < p.overdriveUntilMs) {
      return;
    }
    if (this.serverTimeMs >= p.overdriveReadyAtMs) {
      p.overdriveUntilMs = this.serverTimeMs + MP_COMBAT.overdriveMs;
      p.overdriveReadyAtMs = p.overdriveUntilMs + MP_COMBAT.overdriveCooldownMs;
    }
  }

  private stepJunie(dtSec: number, dtMs: number): void {
    for (const p of this.players.values()) {
      if (!p.connected || p.dead || !p.powers.junieOrbit) {
        continue;
      }
      p.junieAngle += MP_COMBAT.junieOrbitSpeed * dtSec;
      p.junieFireCdMs = Math.max(0, p.junieFireCdMs - dtMs);
      p.junieContactCdMs = Math.max(0, p.junieContactCdMs - dtMs);

      const jx = p.x + Math.cos(p.junieAngle) * MP_COMBAT.junieOrbitRadius;
      const jy = p.y + Math.sin(p.junieAngle) * MP_COMBAT.junieOrbitRadius;

      if (p.junieContactCdMs <= 0) {
        for (const e of this.enemies) {
          if (e.hp <= 0) {
            continue;
          }
          const dx = e.x - jx;
          const dy = e.y - jy;
          const minDist = e.radius + MP_COMBAT.junieRadius;
          if (dx * dx + dy * dy <= minDist * minDist) {
            e.hp -= MP_COMBAT.junieContactDamage;
            p.junieContactCdMs = MP_COMBAT.junieContactCooldownMs;
            if (e.hp <= 0) {
              this.killEnemy(e, p.id);
            }
            break;
          }
        }
      }

      if (!p.powers.junieShoot || p.junieFireCdMs > 0) {
        continue;
      }
      const targets = this.pickJunieTargets(jx, jy, p.powers.junieMulti ? 3 : 1);
      if (targets.length === 0) {
        continue;
      }
      let fireMs: number = MP_COMBAT.junieFireRateMs * p.powers.cooldownMul;
      if (p.powers.junieMulti) {
        fireMs = Math.max(140, Math.round(fireMs * 0.7));
      }
      p.junieFireCdMs = fireMs;
      for (const t of targets) {
        const dx = t.x - jx;
        const dy = t.y - jy;
        const len = Math.hypot(dx, dy) || 1;
        this.spawnProjectile({
          ownerId: p.id,
          x: jx,
          y: jy,
          vx: (dx / len) * MP_COMBAT.junieBulletSpeed,
          vy: (dy / len) * MP_COMBAT.junieBulletSpeed,
          damage: p.damage,
          pierceLeft: 0,
          life: 1.8,
        });
      }
    }
  }

  private pickJunieTargets(jx: number, jy: number, count: number): SimEnemy[] {
    const scored = this.enemies
      .filter((e) => e.hp > 0)
      .map((e) => ({
        e,
        d2: (e.x - jx) ** 2 + (e.y - jy) ** 2,
      }))
      .sort((a, b) => a.d2 - b.d2);
    return scored.slice(0, count).map((s) => s.e);
  }

  private ensureAirAgents(p: SimPlayer): void {
    const want = Math.min(MP_COMBAT.airMaxAgents, p.powers.airAgents);
    while (p.airAgents.length < want) {
      p.airAgents.push({
        x: p.x + (this.random() - 0.5) * 40,
        y: p.y + (this.random() - 0.5) * 40,
        fireCdMs: 200 + this.random() * 200,
      });
    }
    if (p.airAgents.length > want) {
      p.airAgents.length = want;
    }
  }

  private stepAirAgents(dtSec: number, dtMs: number): void {
    for (const p of this.players.values()) {
      if (!p.connected || p.dead || p.powers.airAgents <= 0) {
        p.airAgents = [];
        continue;
      }
      this.ensureAirAgents(p);
      for (const agent of p.airAgents) {
        agent.fireCdMs = Math.max(0, agent.fireCdMs - dtMs);
        let nearest: SimEnemy | null = null;
        let best = Number.POSITIVE_INFINITY;
        for (const e of this.enemies) {
          if (e.hp <= 0) {
            continue;
          }
          const d2 = (e.x - agent.x) ** 2 + (e.y - agent.y) ** 2;
          if (d2 < best) {
            best = d2;
            nearest = e;
          }
        }
        const tx = nearest?.x ?? p.x;
        const ty = nearest?.y ?? p.y;
        const dx = tx - agent.x;
        const dy = ty - agent.y;
        const len = Math.hypot(dx, dy) || 1;
        agent.x += (dx / len) * MP_COMBAT.airSpeed * dtSec;
        agent.y += (dy / len) * MP_COMBAT.airSpeed * dtSec;
        agent.x = Math.max(8, Math.min(this.worldWidth - 8, agent.x));
        agent.y = Math.max(8, Math.min(this.worldHeight - 8, agent.y));

        if (!nearest || agent.fireCdMs > 0) {
          continue;
        }
        agent.fireCdMs = MP_COMBAT.airFireRateMs * p.powers.cooldownMul;
        this.spawnProjectile({
          ownerId: p.id,
          x: agent.x,
          y: agent.y,
          vx: (dx / len) * MP_COMBAT.airBulletSpeed,
          vy: (dy / len) * MP_COMBAT.airBulletSpeed,
          damage: MP_COMBAT.airDamage,
          pierceLeft: 0,
          life: 1.8,
        });
      }
    }
  }

  private stepAuras(dtMs: number): void {
    for (const p of this.players.values()) {
      if (!p.connected || p.dead || !p.powers.aura) {
        continue;
      }
      p.auraAccMs += dtMs;
      if (p.auraAccMs < MP_COMBAT.auraTickMs) {
        continue;
      }
      p.auraAccMs = 0;
      const stacks = Math.max(1, p.powers.auraStacks);
      const radius = MP_COMBAT.auraRadius * (1 + 0.15 * (stacks - 1));
      const dmg = MP_COMBAT.auraDps * 0.25 * stacks;
      const r2 = radius * radius;
      for (const e of this.enemies) {
        if (e.hp <= 0) {
          continue;
        }
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        if (dx * dx + dy * dy > r2) {
          continue;
        }
        e.hp -= dmg;
        if (e.hp <= 0) {
          this.killEnemy(e, p.id);
        }
      }
    }
  }

  private stepPoison(dtSec: number): void {
    for (const e of this.enemies) {
      if (e.hp <= 0 || e.poisonUntilMs <= this.serverTimeMs || e.poisonDps <= 0) {
        continue;
      }
      e.hp -= e.poisonDps * dtSec;
      if (e.hp <= 0) {
        this.killEnemy(e, e.poisonOwnerId);
      }
    }
  }

  private applyPoison(enemy: SimEnemy, owner: SimPlayer): void {
    if (!owner.powers.poison) {
      return;
    }
    const stacks = Math.max(1, owner.powers.poisonStacks);
    enemy.poisonUntilMs =
      this.serverTimeMs + MP_COMBAT.poisonMs * (1 + 0.2 * (stacks - 1));
    enemy.poisonDps = MP_COMBAT.poisonDps * stacks;
    enemy.poisonOwnerId = owner.id;
  }

  private stepRegen(dtMs: number): void {
    for (const p of this.players.values()) {
      if (!p.connected || p.dead || !p.powers.regen) {
        continue;
      }
      p.regenAccMs += dtMs;
      if (p.regenAccMs < 1000) {
        continue;
      }
      p.regenAccMs -= 1000;
      const heal = MP_COMBAT.regenPerSec * Math.max(1, p.powers.regenStacks);
      p.hp = Math.min(p.maxHp, p.hp + heal);
    }
  }

  private stepTeamcityPulses(): void {
    for (const p of this.players.values()) {
      if (!p.connected || p.dead || !p.powers.teamcityPulse) {
        continue;
      }
      if (this.serverTimeMs < p.teamcityReadyAtMs) {
        continue;
      }
      const stacks = Math.max(1, p.powers.pulseStacks);
      const gap =
        MP_COMBAT.teamcityPulseMs * p.powers.cooldownMul * (1 - 0.08 * (stacks - 1));
      p.teamcityReadyAtMs = this.serverTimeMs + gap;
      this.pulseExplosion(
        p.x,
        p.y,
        MP_COMBAT.teamcityPulseRadius,
        MP_COMBAT.teamcityPulseDamage * stacks,
        p.id,
      );
    }
  }

  private pushCombatFx(kind: number, x: number, y: number, radius: number): void {
    if (this.pendingCombatFx.length >= 12) {
      return;
    }
    this.pendingCombatFx.push({
      kind,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      radius: Math.round(radius),
    });
  }

  private pulseExplosion(
    x: number,
    y: number,
    radius: number,
    damage: number,
    ownerId: number,
  ): void {
    this.pushCombatFx(1, x, y, radius);
    const r2 = radius * radius;
    for (const e of [...this.enemies]) {
      if (e.hp <= 0) {
        continue;
      }
      const dx = e.x - x;
      const dy = e.y - y;
      if (dx * dx + dy * dy > r2) {
        continue;
      }
      e.hp -= damage;
      if (e.hp <= 0) {
        this.killEnemy(e, ownerId);
      }
    }
  }

  private updateYoutrackMarks(): void {
    for (const p of this.players.values()) {
      if (!p.connected || p.dead || !p.powers.youtrackMark) {
        p.markedEnemyId = 0;
        continue;
      }
      let best: SimEnemy | null = null;
      let bestScore = -1;
      for (const e of this.enemies) {
        if (e.hp <= 0) {
          continue;
        }
        const score = e.hp + e.damage * 2;
        if (score > bestScore) {
          bestScore = score;
          best = e;
        }
      }
      p.markedEnemyId = best?.id ?? 0;
    }
  }

  private rebuildEnemyGrid(): void {
    this.enemyGrid.clear();
    for (const e of this.enemies) {
      this.enemyGrid.insert(e.id, e.x, e.y);
    }
  }

  private resolveContactDamage(): void {
    const byId = new Map<number, SimEnemy>();
    for (const e of this.enemies) {
      byId.set(e.id, e);
    }
    for (const p of this.players.values()) {
      if (!p.connected || p.dead || p.contactCooldownMs > 0) {
        continue;
      }
      const ids = this.enemyGrid.query(p.x, p.y, PLAYER_RADIUS + 40);
      for (const id of ids) {
        const e = byId.get(id);
        if (!e) {
          continue;
        }
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const minDist = e.radius + PLAYER_RADIUS;
        if (dx * dx + dy * dy <= minDist * minDist) {
          this.damagePlayer(p, e.damage);
          p.contactCooldownMs = CONTACT_COOLDOWN_MS;
          this.applyIceShove(p, e);
          break;
        }
      }
    }
  }

  /** Separation nudge only — no ice coast (coast fought chase auth and looked like snap-back). */
  private applyIceShove(p: SimPlayer, e: SimEnemy): void {
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const pw = PLAYER_RADIUS;
    const ew = e.radius;
    let nx = 0;
    let ny = 0;
    if (Math.abs(dx) / (pw + ew) > Math.abs(dy) / (pw + ew)) {
      nx = dx < 0 ? -1 : 1;
    } else {
      ny = dy < 0 ? -1 : 1;
    }
    e.x += nx * 10;
    e.y += ny * 10;
    e.shoveVx = 0;
    e.shoveVy = 0;
    e.reboundUntilMs = 0;
  }

  /** True if segment (x0,y0)→(x1,y1) comes within radius of (cx,cy). */
  private static segmentHitsCircle(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    cx: number,
    cy: number,
    radius: number,
  ): boolean {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len2 = dx * dx + dy * dy;
    let t = 0;
    if (len2 > 1e-8) {
      t = ((cx - x0) * dx + (cy - y0) * dy) / len2;
      if (t < 0) {
        t = 0;
      } else if (t > 1) {
        t = 1;
      }
    }
    const px = x0 + dx * t - cx;
    const py = y0 + dy * t - cy;
    return px * px + py * py <= radius * radius;
  }

  private resolveBulletHits(): void {
    const byId = new Map<number, SimEnemy>();
    for (const e of this.enemies) {
      byId.set(e.id, e);
    }
    const alive: SimProjectile[] = [];
    for (const b of this.projectiles) {
      let gone =
        b.life <= 0 ||
        b.x < -20 ||
        b.x > this.worldWidth + 20 ||
        b.y < -20 ||
        b.y > this.worldHeight + 20;
      if (!gone) {
        const moveDx = b.x - b.prevX;
        const moveDy = b.y - b.prevY;
        const moveDist = Math.hypot(moveDx, moveDy);
        // Broad-phase around the whole flight segment (end-point-only missed fast shots).
        const ids = this.enemyGrid.query(
          (b.prevX + b.x) * 0.5,
          (b.prevY + b.y) * 0.5,
          48 + moveDist * 0.5,
        );
        // Sort by distance along the shot so pierce order is front-to-back.
        if (ids.length > 1 && moveDist > 1e-4) {
          ids.sort((idA, idB) => {
            const ea = byId.get(idA);
            const eb = byId.get(idB);
            if (!ea || !eb) {
              return 0;
            }
            const ta = ((ea.x - b.prevX) * moveDx + (ea.y - b.prevY) * moveDy) / (moveDist * moveDist);
            const tb = ((eb.x - b.prevX) * moveDx + (eb.y - b.prevY) * moveDy) / (moveDist * moveDist);
            return ta - tb;
          });
        }
        for (const id of ids) {
          if (b.hitIds.has(id)) {
            continue;
          }
          const e = byId.get(id);
          if (!e || e.hp <= 0) {
            continue;
          }
          const minDist = e.radius + BULLET_RADIUS;
          if (
            !MatchSimulation.segmentHitsCircle(
              b.prevX,
              b.prevY,
              b.x,
              b.y,
              e.x,
              e.y,
              minDist,
            )
          ) {
            continue;
          }
          b.hitIds.add(id);
          let hitDmg = b.damage;
          const owner = this.players.get(b.ownerId);
          if (owner) {
            if (owner.powers.qodanaWeaken) {
              const dx = e.x - owner.x;
              const dy = e.y - owner.y;
              if (dx * dx + dy * dy <= MP_COMBAT.qodanaRadius ** 2) {
                hitDmg *= MP_COMBAT.qodanaWeakenMul;
              }
            }
            if (owner.powers.youtrackMark && owner.markedEnemyId === e.id) {
              hitDmg *=
                MP_COMBAT.youtrackBonusDamage *
                (1 + 0.1 * (Math.max(1, owner.powers.markStacks) - 1));
            }
            e.hp -= hitDmg;
            this.applyPoison(e, owner);
            if (owner.powers.chain) {
              this.applyChain(e, hitDmg, owner.powers.smartTarget, b.ownerId);
            }
            if (owner.powers.explodeOnHit) {
              const stacks = Math.max(1, owner.powers.explodeStacks);
              this.pulseExplosion(
                e.x,
                e.y,
                MP_COMBAT.explodeRadius * (1 + 0.1 * (stacks - 1)),
                MP_COMBAT.explodeDamage * stacks,
                b.ownerId,
              );
            }
          } else {
            e.hp -= hitDmg;
          }
          if (e.hp <= 0) {
            this.killEnemy(e, b.ownerId);
          }
          if (b.pierceLeft > 0) {
            b.pierceLeft -= 1;
          } else {
            gone = true;
            break;
          }
        }
      }
      if (!gone) {
        alive.push(b);
      } else {
        this.noteProjectileDespawn(b.id);
      }
    }
    this.projectiles = alive;
  }

  private applyChain(
    from: SimEnemy,
    damage: number,
    smartTarget: boolean,
    killerId: number,
  ): void {
    const radius = MP_COMBAT.chainRadius;
    let best: SimEnemy | null = null;
    let bestScore = smartTarget ? -1 : Number.POSITIVE_INFINITY;
    for (const e of this.enemies) {
      if (e.id === from.id || e.hp <= 0) {
        continue;
      }
      const d = Math.hypot(e.x - from.x, e.y - from.y);
      if (d > radius) {
        continue;
      }
      if (smartTarget) {
        const score = e.hp + e.damage * 2;
        if (score > bestScore) {
          bestScore = score;
          best = e;
        }
      } else if (d < bestScore) {
        bestScore = d;
        best = e;
      }
    }
    if (!best) {
      return;
    }
    best.hp -= damage * MP_COMBAT.chainDamageFactor;
    if (best.hp <= 0) {
      this.killEnemy(best, killerId);
    }
  }

  private killEnemy(enemy: SimEnemy, killerId: number): void {
    const idx = this.enemies.findIndex((e) => e.id === enemy.id);
    if (idx < 0) {
      return;
    }
    this.enemies.splice(idx, 1);
    this.noteEnemyDespawn(enemy.id);
    const killer = this.players.get(killerId);
    if (killer) {
      killer.kills += 1;
      killer.killsTowardLevel += 1;
      this.tryLevelUp(killer);
    }
    let fill = FILL_PER_KILL;
    if (killer) {
      fill += killer.powers.deadlineFillBonus;
    }
    this.deadlineFill = Math.min(1, this.deadlineFill + fill);

    if (enemy.type === 'scopeCreep') {
      for (let i = 0; i < 3; i += 1) {
        const ox = (this.random() - 0.5) * 40;
        const oy = (this.random() - 0.5) * 40;
        if (!this.spawnEnemyAt('bug', enemy.x + ox, enemy.y + oy)) {
          break;
        }
      }
    }
  }

  private tryLevelUp(p: SimPlayer): void {
    if (p.pendingOffer) {
      return;
    }
    const need = killsRequiredForLevel(p.level);
    if (p.killsTowardLevel < need) {
      return;
    }
    p.killsTowardLevel -= need;
    p.level += 1;
    const choices = pickMpUpgradeChoices(p.acquired, 3, this.random);
    if (choices.length === 0) {
      return;
    }
    const expiresAtMs = this.serverTimeMs + MP_UPGRADE_TIMEOUT_MS;
    p.pendingOffer = { choices, expiresAtMs };
    this.upgradeEvents.push({
      type: 'UPGRADE_AVAILABLE',
      playerId: p.id,
      level: p.level,
      choices,
      expiresAtMs,
      serverTimeMs: this.serverTimeMs,
    });
  }

  private expireUpgradeOffers(): void {
    for (const p of this.players.values()) {
      if (!p.pendingOffer) {
        continue;
      }
      if (this.serverTimeMs < p.pendingOffer.expiresAtMs) {
        continue;
      }
      const auto = p.pendingOffer.choices[0];
      if (auto) {
        this.applyUpgrade(p, auto.id);
      } else {
        p.pendingOffer = null;
      }
    }
  }

  /** Client pick or server auto-pick. Returns false if invalid. */
  selectUpgrade(playerId: number, upgradeId: string): boolean {
    const p = this.players.get(playerId);
    if (!p?.pendingOffer) {
      return false;
    }
    if (!p.pendingOffer.choices.some((c) => c.id === upgradeId)) {
      return false;
    }
    return this.applyUpgrade(p, upgradeId);
  }

  private applyUpgrade(p: SimPlayer, upgradeId: string): boolean {
    if (p.acquired.includes(upgradeId)) {
      p.pendingOffer = null;
      return false;
    }
    p.acquired.push(upgradeId);
    p.pendingOffer = null;
    p.powers = deriveMpPowers(p.acquired);
    const stats = mpStatsFromPowers(p.powers);
    p.moveSpeed = stats.moveSpeed;
    p.fireRateMs = stats.fireRateMs;
    p.damage = stats.damage;
    p.pierce = stats.pierce;
    if (p.powers.pendingHeal > 0) {
      p.hp = Math.min(p.maxHp, p.hp + p.powers.pendingHeal);
      p.powers.pendingHeal = 0;
    }
    if (p.powers.shield > p.shield) {
      p.shield = p.powers.shield;
    }
    if (p.powers.overdrive && p.overdriveReadyAtMs === 0) {
      p.overdriveReadyAtMs = this.serverTimeMs;
    }
    if (p.powers.teamcityPulse && p.teamcityReadyAtMs === 0) {
      p.teamcityReadyAtMs = this.serverTimeMs + 500;
    }
    this.ensureAirAgents(p);
    this.upgradeEvents.push({
      type: 'UPGRADE_ACQUIRED',
      playerId: p.id,
      upgradeId,
      level: p.level,
      acquired: [...p.acquired],
    });
    return true;
  }

  drainUpgradeEvents(): SimUpgradeEvent[] {
    if (this.upgradeEvents.length === 0) {
      return [];
    }
    const out = this.upgradeEvents;
    this.upgradeEvents = [];
    return out;
  }

  private damagePlayer(p: SimPlayer, amount: number): void {
    if (p.dead) {
      return;
    }
    if (this.serverTimeMs < p.invulnUntilMs) {
      return;
    }
    let dmg = amount * p.powers.damageTakenMul;
    if (p.powers.qodanaWeaken) {
      // Nearby weakened foes hit softer.
      for (const e of this.enemies) {
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        if (dx * dx + dy * dy <= MP_COMBAT.qodanaRadius ** 2) {
          dmg *= MP_COMBAT.qodanaWeakenMul;
          break;
        }
      }
    }
    if (p.shield > 0) {
      const absorb = Math.min(p.shield, dmg);
      p.shield -= absorb;
      dmg -= absorb;
    }
    if (dmg <= 0) {
      return;
    }
    p.hp = Math.max(0, p.hp - dmg);
    if (p.hp <= 0) {
      p.dead = true;
      p.hp = 0;
      p.moveX = 0;
      p.moveY = 0;
      p.vx = 0;
      p.vy = 0;
      p.deaths += 1;
      p.respawnAtMs = this.serverTimeMs + MP_CONFIG.respawnCooldownMs;
      const score = p.kills * 10;
      this.lifeEvents.push({
        type: 'PLAYER_DIED',
        playerId: p.id,
        nickname: p.nickname,
        kills: p.kills,
        score,
        respawnInMs: MP_CONFIG.respawnCooldownMs,
      });
    }
  }

  /** Revive after cooldown. Keeps kills/score; full HP; new safe spawn. */
  tryRespawn(playerId: number): boolean {
    const p = this.players.get(playerId);
    if (!p || !p.dead || !p.connected) {
      return false;
    }
    if (this.serverTimeMs < p.respawnAtMs) {
      return false;
    }
    if (this.state !== 'RUNNING') {
      return false;
    }

    const spawnIndex = p.id % 5;
    p.x = this.worldWidth * 0.35 + spawnIndex * 70;
    p.y = this.worldHeight * 0.5;
    p.vx = 0;
    p.vy = 0;
    p.moveX = 0;
    p.moveY = 0;
    p.hp = p.maxHp;
    p.dead = false;
    p.respawnAtMs = 0;
    p.contactCooldownMs = SPAWN_INVULN_MS;
    p.invulnUntilMs = this.serverTimeMs + SPAWN_INVULN_MS;
    p.fireCooldownMs = 200;

    this.lifeEvents.push({
      type: 'PLAYER_RESPAWNED',
      playerId: p.id,
      x: p.x,
      y: p.y,
    });
    return true;
  }

  drainLifeEvents(): SimLifeEvent[] {
    if (this.lifeEvents.length === 0) {
      return [];
    }
    const out = this.lifeEvents;
    this.lifeEvents = [];
    return out;
  }

  private cullProjectiles(): void {
    while (this.projectiles.length > MP_CONFIG.softProjectileCap) {
      this.dropFarthestProjectile();
    }
  }

  private updateRoomLevel(): void {
    let maxLevel = 1;
    for (const p of this.players.values()) {
      if (p.level > maxLevel) {
        maxLevel = p.level;
      }
    }
    this.roomLevel = maxLevel;
  }

  private checkMatchEnd(): void {
    if (this.deadlineFill >= 1) {
      this.state = 'COMPLETED';
      return;
    }
    if (this.timeLeft <= 0) {
      this.state = 'FAILED';
      return;
    }
    // Connected dead players can still respawn — do not wipe-fail the room.
    // Match ends by deadline/timer (or later explicit forfeit), not by a brief all-down window.
  }

  buildSnapshot(opts?: { keyframe?: boolean }): WorldSnapshot {
    const q1 = (n: number) => Math.round(n * 10) / 10;
    const players: SnapshotPlayer[] = [];
    for (const p of this.players.values()) {
      let flags = 0;
      if (!p.connected) {
        flags |= 1;
      }
      if (p.dead) {
        flags |= 2;
      }
      if (p.powers.junieOrbit && !p.dead) {
        flags |= 4;
      }
      if (!p.dead && p.powers.overdrive && this.serverTimeMs < p.overdriveUntilMs) {
        flags |= 8;
      }
      if (!p.dead && p.shield > 0) {
        flags |= 16;
      }
      const respawnInMs = p.dead
        ? Math.max(0, Math.ceil(p.respawnAtMs - this.serverTimeMs))
        : 0;
      const row: SnapshotPlayer = {
        id: p.id,
        x: q1(p.x),
        y: q1(p.y),
        vx: q1(p.vx),
        vy: q1(p.vy),
        aimX: q1(p.aimX),
        aimY: q1(p.aimY),
        hp: p.hp,
        maxHp: p.maxHp,
        flags,
        kills: p.kills,
        level: p.level,
        killsTowardLevel: p.killsTowardLevel,
        respawnInMs,
        moveSpeed: p.moveSpeed,
      };
      if (p.powers.junieOrbit && !p.dead) {
        row.junieX = q1(p.x + Math.cos(p.junieAngle) * MP_COMBAT.junieOrbitRadius);
        row.junieY = q1(p.y + Math.sin(p.junieAngle) * MP_COMBAT.junieOrbitRadius);
      }
      if (!p.dead && p.airAgents.length > 0) {
        row.agents = p.airAgents.map((a) => ({ x: q1(a.x), y: q1(a.y) }));
      }
      if (!p.dead && p.powers.aura) {
        const stacks = Math.max(1, p.powers.auraStacks);
        row.auraRadius = MP_COMBAT.auraRadius * (1 + 0.15 * (stacks - 1));
      }
      if (!p.dead && p.powers.qodanaWeaken) {
        row.qodanaRadius = MP_COMBAT.qodanaRadius;
      }
      if (!p.dead && p.shield > 0) {
        row.shield = Math.max(0, Math.round(p.shield));
      }
      players.push(row);
    }

    const snapshot: WorldSnapshot = {
      tick: this.tick,
      serverTimeMs: this.serverTimeMs,
      roomState: this.state,
      deadlineFill: this.deadlineFill,
      timeLeft: this.timeLeft,
      players,
    };

    if (this.sandbox) {
      snapshot.enemies = this.enemies.map((e) => ({
        id: e.id,
        type: e.code,
        x: q1(e.x),
        y: q1(e.y),
        vx: q1(e.vx),
        vy: q1(e.vy),
        hp: Math.max(0, Math.ceil(e.hp)),
        maxHp: Math.max(0, Math.ceil(e.maxHp)),
        radius: Math.round(e.radius),
      }));
      if (this.sandboxProjectiles.length > 0) {
        snapshot.projectiles = this.sandboxProjectiles.map((b) => ({
          id: b.id,
          ownerId: 0,
          x: q1(b.x),
          y: q1(b.y),
          vx: q1(b.vx),
          vy: q1(b.vy),
        }));
      }
    } else if (opts?.keyframe) {
      // Full replace streams — client culls anything not listed (recovers lost deltas).
      // Always set arrays (even empty) so ghosts/strays are removed.
      snapshot.enemies = this.enemies.map((e) => ({
        id: e.id,
        type: e.code,
        x: q1(e.x),
        y: q1(e.y),
        vx: q1(e.vx),
        vy: q1(e.vy),
        hp: Math.max(0, Math.ceil(e.hp)),
        maxHp: Math.max(0, Math.ceil(e.maxHp)),
        radius: Math.round(e.radius),
      }));
      snapshot.projectiles = this.projectiles.map((b) => ({
        id: b.id,
        ownerId: b.ownerId,
        x: q1(b.x),
        y: q1(b.y),
        vx: q1(b.vx),
        vy: q1(b.vy),
      }));
    } else {
      // Copy pending queues — do NOT clear here. GameRoom commits only after a
      // successful send; clearing before send dropped spawns when backpressure skipped.
      if (this.pendingEnemySpawns.length > 0) {
        snapshot.enemySpawns = this.pendingEnemySpawns.slice();
      }
      if (this.pendingEnemyDespawns.length > 0) {
        snapshot.enemyDespawnIds = this.pendingEnemyDespawns.slice();
      }
      // 30 Hz poses again — with live cap 40 the wire cost is fine; half-rate + hitch
      // made late-match chases look like bullet skips.
      if (this.enemies.length > 0) {
        const updates: SnapshotEnemyPose[] = this.enemies.map((e) => ({
          id: e.id,
          x: q1(e.x),
          y: q1(e.y),
          hp: Math.max(0, Math.ceil(e.hp)),
          maxHp: Math.max(0, Math.ceil(e.maxHp)),
          radius: Math.round(e.radius),
          vx: q1(e.vx),
          vy: q1(e.vy),
        }));
        snapshot.enemyUpdates = updates;
      }
      if (this.pendingProjSpawns.length > 0) {
        snapshot.projectileSpawns = this.pendingProjSpawns.slice();
      }
      if (this.pendingProjDespawns.length > 0) {
        snapshot.projectileDespawnIds = this.pendingProjDespawns.slice();
      }
    }

    if (this.pendingCombatFx.length > 0) {
      snapshot.combatFx = this.pendingCombatFx.slice();
    }
    const marks: number[] = [];
    const seenMark = new Set<number>();
    for (const p of this.players.values()) {
      if (p.markedEnemyId > 0 && !seenMark.has(p.markedEnemyId)) {
        seenMark.add(p.markedEnemyId);
        marks.push(p.markedEnemyId);
      }
    }
    if (marks.length > 0) {
      snapshot.markedEnemyIds = marks;
    }
    const poisoned: number[] = [];
    for (const e of this.enemies) {
      if (e.poisonUntilMs > this.serverTimeMs && e.poisonDps > 0) {
        poisoned.push(e.id);
      }
    }
    if (poisoned.length > 0) {
      snapshot.poisonedEnemyIds = poisoned;
    }

    return snapshot;
  }

  /** Call only after a snapshot payload was delivered to at least one client. */
  commitSnapshotDeltas(): void {
    this.pendingEnemySpawns = [];
    this.pendingEnemyDespawns = [];
    this.pendingProjSpawns = [];
    this.pendingProjDespawns = [];
    this.pendingCombatFx = [];
  }

  entityCount(): number {
    return (
      this.players.size +
      this.enemies.length +
      this.projectiles.length +
      this.sandboxProjectiles.length
    );
  }
}
