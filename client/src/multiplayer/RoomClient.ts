/**
 * WebSocket room client — same-origin /ws.
 * Auto-reconnects after unexpected closes (phone background / flaky LAN).
 */
import {
  decodeSnapshotMessage,
  PROTOCOL_VERSION,
  type ClientMessage,
  type SandboxConfig,
  type ServerMessage,
  type WorldSnapshot,
} from '@kill-build/shared';
import { SnapshotBuffer } from './SnapshotBuffer';
import type { NetworkMetrics } from './NetworkMetrics';

export type RoomClientHandlers = {
  onJoined?: (info: {
    roomId: string;
    playerId: number;
    sessionToken: string;
    worldWidth: number;
    worldHeight: number;
    sandbox: boolean;
  }) => void;
  onSnapshot?: (snapshot: WorldSnapshot, bytes: number) => void;
  onPlayerDied?: (info: {
    playerId: number;
    nickname: string;
    kills: number;
    score: number;
    respawnInMs: number;
  }) => void;
  onPlayerRespawned?: (info: { playerId: number; x: number; y: number }) => void;
  onUpgradeAvailable?: (info: Extract<ServerMessage, { type: 'UPGRADE_AVAILABLE' }>) => void;
  onUpgradeAcquired?: (info: Extract<ServerMessage, { type: 'UPGRADE_ACQUIRED' }>) => void;
  onMatchEnded?: (info: Extract<ServerMessage, { type: 'MATCH_ENDED' }>) => void;
  onError?: (code: string, message: string) => void;
  onClose?: () => void;
  onReconnecting?: () => void;
};

function wsUrl(): string {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws`;
}

export class RoomClient {
  private ws: WebSocket | null = null;
  private pingTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempt = 0;
  private intentionalClose = false;
  private nickname = '';
  private joinSandbox: SandboxConfig | undefined;
  readonly buffer = new SnapshotBuffer();
  playerId: number | null = null;
  sessionToken: string | null = null;
  roomId: string | null = null;

  constructor(
    private readonly handlers: RoomClientHandlers = {},
    private readonly metrics?: NetworkMetrics,
  ) {}

  get isOpen(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  connect(nickname: string, opts?: { sessionToken?: string; sandbox?: SandboxConfig }): void {
    this.intentionalClose = false;
    this.nickname = nickname;
    this.joinSandbox = opts?.sandbox;
    if (opts?.sessionToken) {
      this.sessionToken = opts.sessionToken;
    }
    this.clearReconnect();
    this.openSocket();
  }

  /** Resume after phone background / flaky Wi-Fi if the socket dropped. */
  tryReconnect(): void {
    if (this.intentionalClose || this.isOpen || !this.nickname) {
      return;
    }
    this.clearReconnect();
    this.handlers.onReconnecting?.();
    this.openSocket();
  }

  private openSocket(): void {
    this.clearPing();
    if (this.ws) {
      const prev = this.ws;
      this.ws = null;
      try {
        prev.close();
      } catch {
        // ignore
      }
    }

    const ws = new WebSocket(wsUrl());
    ws.binaryType = 'arraybuffer';
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.reconnectAttempt = 0;
      const msg: ClientMessage = {
        type: 'JOIN_ROOM',
        protocolVersion: PROTOCOL_VERSION,
        nickname: this.nickname,
        sessionToken: this.sessionToken ?? readStoredMpSession(),
        sandbox: this.joinSandbox,
      };
      this.send(msg);
      this.pingTimer = window.setInterval(() => {
        this.send({ type: 'PING', clientTimeMs: performance.now() });
      }, 1000);
    });

    ws.addEventListener('message', (ev) => {
      if (ev.data instanceof ArrayBuffer) {
        const bytes = ev.data.byteLength;
        const decoded = decodeSnapshotMessage(new Uint8Array(ev.data));
        if (!decoded) {
          return;
        }
        this.onServerMessage(
          { type: decoded.type, snapshot: decoded.snapshot },
          bytes,
        );
        return;
      }
      if (typeof Blob !== 'undefined' && ev.data instanceof Blob) {
        void ev.data.arrayBuffer().then((ab) => {
          const decoded = decodeSnapshotMessage(new Uint8Array(ab));
          if (!decoded) {
            return;
          }
          this.onServerMessage(
            { type: decoded.type, snapshot: decoded.snapshot },
            ab.byteLength,
          );
        });
        return;
      }
      const text = String(ev.data);
      const bytes = text.length;
      let msg: ServerMessage;
      try {
        msg = JSON.parse(text) as ServerMessage;
      } catch {
        return;
      }
      this.onServerMessage(msg, bytes);
    });

    ws.addEventListener('close', () => {
      this.clearPing();
      if (this.ws === ws) {
        this.ws = null;
      }
      if (this.intentionalClose) {
        return;
      }
      this.handlers.onClose?.();
      this.scheduleReconnect();
    });
  }

  private scheduleReconnect(): void {
    if (this.intentionalClose || this.reconnectTimer !== null) {
      return;
    }
    const delay = Math.min(6000, Math.round(400 * Math.pow(1.6, this.reconnectAttempt)));
    this.reconnectAttempt += 1;
    this.handlers.onReconnecting?.();
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.intentionalClose && !this.isOpen) {
        this.openSocket();
      }
    }, delay);
  }

  private onServerMessage(msg: ServerMessage, bytes: number): void {
    switch (msg.type) {
      case 'ROOM_JOINED':
        this.playerId = msg.playerId;
        this.sessionToken = msg.sessionToken;
        this.roomId = msg.roomId;
        this.reconnectAttempt = 0;
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('kill-build-mp-session', msg.sessionToken);
        }
        this.handlers.onJoined?.({
          roomId: msg.roomId,
          playerId: msg.playerId,
          sessionToken: msg.sessionToken,
          worldWidth: msg.worldWidth,
          worldHeight: msg.worldHeight,
          sandbox: msg.sandbox,
        });
        break;
      case 'INITIAL_WORLD_STATE':
      case 'WORLD_SNAPSHOT': {
        const now = performance.now();
        this.buffer.push(msg.snapshot, now);
        this.metrics?.noteSnapshot(bytes);
        this.handlers.onSnapshot?.(msg.snapshot, bytes);
        break;
      }
      case 'PONG': {
        const rtt = this.buffer.applyPong(msg.clientTimeMs, msg.serverTimeMs, performance.now());
        this.metrics?.noteRtt(rtt);
        break;
      }
      case 'METRICS':
        this.metrics?.noteServerMetrics(msg);
        break;
      case 'PLAYER_DIED':
        this.handlers.onPlayerDied?.(msg);
        break;
      case 'PLAYER_RESPAWNED':
        this.handlers.onPlayerRespawned?.(msg);
        break;
      case 'UPGRADE_AVAILABLE':
        this.handlers.onUpgradeAvailable?.(msg);
        break;
      case 'UPGRADE_ACQUIRED':
        this.handlers.onUpgradeAcquired?.(msg);
        break;
      case 'MATCH_ENDED':
        this.handlers.onMatchEnded?.(msg);
        break;
      case 'ERROR':
        this.handlers.onError?.(msg.code, msg.message);
        break;
      default:
        break;
    }
  }

  sendInput(seq: number, moveX: number, moveY: number, aimX: number, aimY: number): void {
    this.send({
      type: 'PLAYER_INPUT',
      seq,
      moveX,
      moveY,
      aimX,
      aimY,
      flags: 0,
    });
  }

  sendRespawnRequest(): void {
    this.send({ type: 'RESPAWN_REQUEST' });
  }

  sendSelectUpgrade(upgradeId: string): void {
    this.send({ type: 'SELECT_UPGRADE', upgradeId });
  }

  sendSandboxConfig(config: SandboxConfig): void {
    this.send({ type: 'SANDBOX_CONFIG', config });
  }

  send(msg: ClientMessage): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    this.ws.send(JSON.stringify(msg));
  }

  private clearPing(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private clearReconnect(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  disconnect(): void {
    this.intentionalClose = true;
    this.clearReconnect();
    this.clearPing();
    if (this.ws) {
      try {
        this.send({ type: 'LEAVE_ROOM' });
      } catch {
        // ignore
      }
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.buffer.clear();
  }
}

export function readStoredMpSession(): string | undefined {
  if (typeof localStorage === 'undefined') {
    return undefined;
  }
  return localStorage.getItem('kill-build-mp-session') ?? undefined;
}
