/**
 * One isolated multiplayer room — players, sim, outbound snapshots.
 */
import { randomUUID } from 'node:crypto';
import {
  encodeSnapshotMessage,
  MP_CONFIG,
  type ClientMessage,
  type RoomLifecycle,
  type SandboxConfig,
  type ServerMessage,
  type WorldSnapshot,
} from '@kill-build/shared';
import type { WebSocket } from 'ws';
import { publishFailedRun, publishSavedRun } from '../booth/liveHub.js';
import { insertRun } from '../db/index.js';
import { MatchSimulation } from './MatchSimulation.js';

export interface RoomSocket {
  ws: WebSocket;
  playerId: number | null;
  sessionToken: string | null;
  /** Skip enqueue when client is too far behind. */
  lastSnapshotBytes: number;
}

interface TickSample {
  ms: number;
}

export class GameRoom {
  readonly id: string;
  readonly sim = new MatchSimulation();
  private sockets = new Map<WebSocket, RoomSocket>();
  private playerSocket = new Map<number, WebSocket>();
  private disposed = false;
  private tickSamples: TickSample[] = [];
  private lastSnapshotBytes = 0;
  private lastEventLoopLagMs = 0;
  private snapAccumMs = 0;
  private simHz: number = MP_CONFIG.simHz;
  private snapshotHz: number = MP_CONFIG.snapshotHz;
  private matchEndedSent = false;
  private matchPersisted = false;
  private disposeAtMs: number | null = null;
  /** After a backpressure skip, next snapshot is a full enemy/projectile replace. */
  private needsKeyframe = false;

  constructor(id?: string) {
    this.id = id ?? randomUUID().slice(0, 8);
  }

  get state(): RoomLifecycle {
    return this.sim.state;
  }

  get isDisposed(): boolean {
    return this.disposed;
  }

  connectedPlayers(): number {
    let n = 0;
    for (const p of this.sim.getPlayers()) {
      if (p.connected) {
        n += 1;
      }
    }
    return n;
  }

  hasCapacity(): boolean {
    return this.sim.playerCount() < MP_CONFIG.maxPlayersPerRoom;
  }

  attachSocket(ws: WebSocket): RoomSocket {
    const slot: RoomSocket = {
      ws,
      playerId: null,
      sessionToken: null,
      lastSnapshotBytes: 0,
    };
    this.sockets.set(ws, slot);
    return slot;
  }

  handleMessage(ws: WebSocket, msg: ClientMessage, nowMs: number): void {
    const slot = this.sockets.get(ws);
    if (!slot) {
      return;
    }

    switch (msg.type) {
      case 'JOIN_ROOM':
        this.handleJoin(slot, msg, nowMs);
        break;
      case 'PLAYER_INPUT':
        if (slot.playerId !== null) {
          this.sim.applyInput(
            slot.playerId,
            msg.seq,
            msg.moveX,
            msg.moveY,
            msg.aimX,
            msg.aimY,
          );
        }
        break;
      case 'PING':
        this.send(ws, {
          type: 'PONG',
          clientTimeMs: msg.clientTimeMs,
          serverTimeMs: nowMs,
        });
        break;
      case 'LEAVE_ROOM':
        this.handleLeave(slot, 'leave');
        break;
      case 'SANDBOX_CONFIG':
        this.applySandbox(msg.config);
        break;
      case 'RESPAWN_REQUEST':
        if (slot.playerId !== null) {
          this.sim.tryRespawn(slot.playerId);
        }
        break;
      case 'SELECT_UPGRADE':
        if (slot.playerId !== null) {
          this.sim.selectUpgrade(slot.playerId, msg.upgradeId);
        }
        break;
      default:
        break;
    }
  }

  private handleJoin(
    slot: RoomSocket,
    msg: Extract<ClientMessage, { type: 'JOIN_ROOM' }>,
    _nowMs: number,
  ): void {
    if (msg.protocolVersion !== 1) {
      this.send(slot.ws, {
        type: 'ERROR',
        code: 'PROTOCOL',
        message: 'Unsupported protocol version',
      });
      return;
    }

    const nick = msg.nickname.trim().slice(0, 16);
    if (nick.length < 1) {
      this.send(slot.ws, {
        type: 'ERROR',
        code: 'NICKNAME',
        message: 'Nickname required',
      });
      return;
    }

    if (msg.sessionToken) {
      const existing = this.sim.findBySession(msg.sessionToken);
      if (existing) {
        const oldWs = this.playerSocket.get(existing.id);
        if (oldWs && oldWs !== slot.ws) {
          this.sockets.delete(oldWs);
          try {
            oldWs.close(4000, 'replaced');
          } catch {
            // ignore
          }
        }
        this.sim.reconnect(existing.id);
        slot.playerId = existing.id;
        slot.sessionToken = existing.sessionToken;
        this.playerSocket.set(existing.id, slot.ws);
        this.sendJoined(slot, existing.id, existing.sessionToken);
        this.broadcastExcept(slot.ws, {
          type: 'PLAYER_JOINED',
          playerId: existing.id,
          nickname: existing.nickname,
        });
        this.send(slot.ws, {
          type: 'INITIAL_WORLD_STATE',
          snapshot: this.sim.buildSnapshot({ keyframe: true }),
        });
        return;
      }
    }

    if (!this.hasCapacity()) {
      this.send(slot.ws, {
        type: 'ERROR',
        code: 'ROOM_FULL',
        message: 'Room is full',
      });
      return;
    }

    const token = msg.sessionToken?.length ? msg.sessionToken : randomUUID();
    const player = this.sim.addPlayer(nick, token);
    slot.playerId = player.id;
    slot.sessionToken = token;
    this.playerSocket.set(player.id, slot.ws);

    if (msg.sandbox?.enabled) {
      this.applySandbox(msg.sandbox);
    }

    this.sendJoined(slot, player.id, token);
    this.broadcastExcept(slot.ws, {
      type: 'PLAYER_JOINED',
      playerId: player.id,
      nickname: nick,
    });
    this.broadcast({
      type: 'ROOM_STATE',
      roomId: this.id,
      state: this.sim.state,
      playerCount: this.connectedPlayers(),
      maxPlayers: MP_CONFIG.maxPlayersPerRoom,
    });
    this.send(slot.ws, {
      type: 'INITIAL_WORLD_STATE',
      snapshot: this.sim.buildSnapshot({ keyframe: true }),
    });
  }

  private sendJoined(slot: RoomSocket, playerId: number, sessionToken: string): void {
    this.send(slot.ws, {
      type: 'ROOM_JOINED',
      protocolVersion: 1,
      roomId: this.id,
      playerId,
      sessionToken,
      worldWidth: this.sim.worldWidth,
      worldHeight: this.sim.worldHeight,
      simHz: this.simHz,
      snapshotHz: this.snapshotHz,
      sandbox: this.sim.sandbox,
    });
  }

  private applySandbox(cfg: SandboxConfig): void {
    if (cfg.simHz && cfg.simHz >= 10 && cfg.simHz <= 60) {
      this.simHz = cfg.simHz;
    }
    if (cfg.snapshotHz && cfg.snapshotHz >= 5 && cfg.snapshotHz <= 60) {
      this.snapshotHz = cfg.snapshotHz;
    }
    this.sim.configureSandbox(cfg);
  }

  handleDisconnect(ws: WebSocket, nowMs: number): void {
    const slot = this.sockets.get(ws);
    if (!slot) {
      return;
    }
    this.sockets.delete(ws);
    if (slot.playerId !== null) {
      this.playerSocket.delete(slot.playerId);
      this.sim.markDisconnected(slot.playerId, nowMs);
      this.broadcast({
        type: 'PLAYER_LEFT',
        playerId: slot.playerId,
        reason: 'disconnect',
      });
    }
  }

  private handleLeave(slot: RoomSocket, reason: string): void {
    if (slot.playerId !== null) {
      const id = slot.playerId;
      this.sim.removePlayer(id);
      this.playerSocket.delete(id);
      this.broadcastExcept(slot.ws, {
        type: 'PLAYER_LEFT',
        playerId: id,
        reason,
      });
      slot.playerId = null;
    }
  }

  /** Fixed-step sim + independent snapshot cadence. */
  onSchedulerPulse(dtMs: number, nowMs: number): void {
    if (this.disposed) {
      return;
    }

    // Expire disconnected seats.
    for (const p of this.sim.getPlayers()) {
      if (
        !p.connected &&
        p.disconnectAt !== null &&
        nowMs - p.disconnectAt >= MP_CONFIG.disconnectGraceMs
      ) {
        this.sim.removePlayer(p.id);
        this.broadcast({
          type: 'PLAYER_LEFT',
          playerId: p.id,
          reason: 'timeout',
        });
      }
    }

    if (this.sim.playerCount() === 0 && this.sockets.size === 0) {
      this.disposed = true;
      this.sim.state = 'DISPOSED';
      return;
    }

    const simDt = 1000 / this.simHz;
    // Scheduler runs at simHz; one step per pulse.
    const t0 = performance.now();
    this.sim.step(simDt / 1000, nowMs);
    const tickMs = performance.now() - t0;
    this.tickSamples.push({ ms: tickMs });
    if (this.tickSamples.length > 64) {
      this.tickSamples.shift();
    }

    for (const ev of this.sim.drainLifeEvents()) {
      if (ev.type === 'PLAYER_DIED') {
        this.broadcast({
          type: 'PLAYER_DIED',
          playerId: ev.playerId,
          nickname: ev.nickname,
          kills: ev.kills,
          score: ev.score,
          respawnInMs: ev.respawnInMs,
        });
        // Booth graveyard animation only — no SQLite row (finalized at match end).
        publishFailedRun({
          id: Date.now(),
          nickname: ev.nickname,
          score: ev.score,
        });
      } else {
        this.broadcast({
          type: 'PLAYER_RESPAWNED',
          playerId: ev.playerId,
          x: ev.x,
          y: ev.y,
        });
      }
    }

    for (const ev of this.sim.drainUpgradeEvents()) {
      if (ev.type === 'UPGRADE_AVAILABLE') {
        const payload = {
          type: 'UPGRADE_AVAILABLE' as const,
          playerId: ev.playerId,
          level: ev.level,
          choices: ev.choices.map((c) => ({
            id: c.id,
            product: c.product,
            title: c.title,
            blurb: c.blurb,
          })),
          expiresAtMs: ev.expiresAtMs,
          serverTimeMs: ev.serverTimeMs,
        };
        // Only the leveling player picks; others ignore UI.
        const ws = this.playerSocket.get(ev.playerId);
        if (ws) {
          this.send(ws, payload);
        }
      } else {
        this.broadcast({
          type: 'UPGRADE_ACQUIRED',
          playerId: ev.playerId,
          upgradeId: ev.upgradeId,
          level: ev.level,
          acquired: ev.acquired,
        });
      }
    }

    if (
      !this.matchEndedSent &&
      (this.sim.state === 'COMPLETED' || this.sim.state === 'FAILED')
    ) {
      this.matchEndedSent = true;
      const outcome = this.sim.state;
      const roster = this.sim.getPlayers().map((p) => ({
        playerId: p.id,
        nickname: p.nickname,
        kills: p.kills,
        score: p.kills * 10,
        deaths: p.deaths,
        level: p.level,
      }));
      this.persistMatchResults(outcome, roster);
      this.broadcast({
        type: 'MATCH_ENDED',
        outcome,
        timeLeft: this.sim.timeLeft,
        deadlineFill: this.sim.deadlineFill,
        players: roster,
      });
      this.disposeAtMs = nowMs + 12_000;
    }

    if (this.disposeAtMs !== null && nowMs >= this.disposeAtMs) {
      this.disposed = true;
      this.sim.state = 'DISPOSED';
      for (const slot of this.sockets.values()) {
        try {
          slot.ws.close(4001, 'match_ended');
        } catch {
          // ignore
        }
      }
      this.sockets.clear();
      this.playerSocket.clear();
      return;
    }

    this.snapAccumMs += dtMs;
    const snapInterval = 1000 / this.snapshotHz;
    if (this.snapAccumMs >= snapInterval) {
      this.snapAccumMs %= snapInterval;
      this.broadcastSnapshot();
    }

    // Periodic metrics (~1 Hz).
    if (this.sim.tick % this.simHz === 0) {
      this.broadcastMetrics();
    }
  }

  private broadcastSnapshot(): void {
    // Keyframe only after a backpressure skip — periodic full replaces caused a
    // visible mass snap-back every ~2s as every entity rewound to auth.
    const snapshot = this.sim.buildSnapshot({ keyframe: this.needsKeyframe });
    const payload = Buffer.from(encodeSnapshotMessage('WORLD_SNAPSHOT', snapshot));
    this.lastSnapshotBytes = payload.byteLength;

    let delivered = 0;
    let skipped = 0;
    for (const slot of this.sockets.values()) {
      if (slot.ws.readyState !== slot.ws.OPEN) {
        continue;
      }
      // Backpressure: skip this client, keep deltas until delivered, then keyframe.
      if (slot.ws.bufferedAmount > 256_000) {
        skipped += 1;
        continue;
      }
      slot.ws.send(payload, { binary: true });
      slot.lastSnapshotBytes = payload.byteLength;
      delivered += 1;
    }
    if (delivered > 0) {
      this.sim.commitSnapshotDeltas();
      // Only the peers that were skipped need a follow-up full replace.
      this.needsKeyframe = skipped > 0;
    }
  }

  private broadcastMetrics(): void {
    const samples = this.tickSamples.map((s) => s.ms).sort((a, b) => a - b);
    const p95 =
      samples.length === 0
        ? 0
        : samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.95))]!;
    const last = samples.length ? samples[samples.length - 1]! : 0;
    const msg: ServerMessage = {
      type: 'METRICS',
      roomId: this.id,
      tickMs: last,
      tickP95Ms: p95,
      snapshotBytes: this.lastSnapshotBytes,
      entityCount: this.sim.entityCount(),
      playerCount: this.connectedPlayers(),
      eventLoopLagMs: this.lastEventLoopLagMs,
    };
    this.broadcast(msg);
  }

  /** One SQLite row per seat at match end (mid-death SSE stays animation-only). */
  private persistMatchResults(
    outcome: 'COMPLETED' | 'FAILED',
    roster: Array<{
      playerId: number;
      nickname: string;
      kills: number;
      score: number;
      deaths: number;
      level: number;
    }>,
  ): void {
    if (this.matchPersisted || this.sim.sandbox) {
      return;
    }
    this.matchPersisted = true;
    const saved = outcome === 'COMPLETED';
    const timeLeft = Math.max(0, Math.round(this.sim.timeLeft));
    for (const row of roster) {
      try {
        const id = insertRun({
          nickname: row.nickname,
          score: row.score,
          kills: row.kills,
          timeLeft,
          saved,
        });
        const entry = { id, nickname: row.nickname, score: row.score };
        if (saved) {
          publishSavedRun(entry);
        }
        // FAILED: mid-run death already pushed graveyard SSE; avoid double spam.
      } catch {
        // Keep match end even if one insert fails.
      }
    }
  }

  setEventLoopLag(ms: number): void {
    this.lastEventLoopLagMs = ms;
  }

  getRates(): { simHz: number; snapshotHz: number } {
    return { simHz: this.simHz, snapshotHz: this.snapshotHz };
  }

  latestSnapshot(): WorldSnapshot {
    return this.sim.buildSnapshot();
  }

  send(ws: WebSocket, msg: ServerMessage): void {
    if (ws.readyState !== ws.OPEN) {
      return;
    }
    if (msg.type === 'WORLD_SNAPSHOT' || msg.type === 'INITIAL_WORLD_STATE') {
      const payload = Buffer.from(encodeSnapshotMessage(msg.type, msg.snapshot));
      ws.send(payload, { binary: true });
      return;
    }
    ws.send(JSON.stringify(msg));
  }

  broadcast(msg: ServerMessage): void {
    if (msg.type === 'WORLD_SNAPSHOT' || msg.type === 'INITIAL_WORLD_STATE') {
      const payload = Buffer.from(encodeSnapshotMessage(msg.type, msg.snapshot));
      for (const slot of this.sockets.values()) {
        if (slot.ws.readyState === slot.ws.OPEN) {
          slot.ws.send(payload, { binary: true });
        }
      }
      return;
    }
    const payload = JSON.stringify(msg);
    for (const slot of this.sockets.values()) {
      if (slot.ws.readyState === slot.ws.OPEN) {
        slot.ws.send(payload);
      }
    }
  }

  broadcastExcept(except: WebSocket, msg: ServerMessage): void {
    if (msg.type === 'WORLD_SNAPSHOT' || msg.type === 'INITIAL_WORLD_STATE') {
      const payload = Buffer.from(encodeSnapshotMessage(msg.type, msg.snapshot));
      for (const slot of this.sockets.values()) {
        if (slot.ws !== except && slot.ws.readyState === slot.ws.OPEN) {
          slot.ws.send(payload, { binary: true });
        }
      }
      return;
    }
    const payload = JSON.stringify(msg);
    for (const slot of this.sockets.values()) {
      if (slot.ws !== except && slot.ws.readyState === slot.ws.OPEN) {
        slot.ws.send(payload);
      }
    }
  }
}
