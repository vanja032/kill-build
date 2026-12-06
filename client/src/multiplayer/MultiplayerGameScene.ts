/**
 * Multiplayer / performance-sandbox scene.
 * Authority on server; local visuals integrate at render rate for smoothness.
 */
import Phaser from 'phaser';
import type { SandboxConfig } from '@kill-build/shared';
import { defForCode, killsRequiredForLevel, MP_CONFIG } from '@kill-build/shared';
import { preloadGameAudio, playBulletThrottled, startBgm } from '../audio/GameAudio';
import { NEON, NEON_HEX } from '../config/theme';
import { BULLET, BULLET_ANIM, bulletFrameKey } from '../entities/Bullet';
import { InputSystem } from '../systems/input';
import { ControlsHint } from '../ui/ControlsHint';
import { ensureLandscape } from '../ui/forceLandscape';
import { getGameHost } from '../ui/domHost';
import { FullscreenToggle } from '../ui/FullscreenToggle';
import { Hud } from '../ui/Hud';
import { ArenaBackdrop } from '../visuals/ArenaBackdrop';
import { DamageFlash } from '../visuals/DamageFlash';
import { KillFx } from '../visuals/KillFx';
import { EntityRenderer } from './EntityRenderer';
import { LocalPlayerPredictor } from './LocalPlayerPredictor';
import { MpUpgradeOverlay } from './MpUpgradeOverlay';
import { netQualityFrom, NetworkMetrics } from './NetworkMetrics';
import { readStoredMpSession, RoomClient } from './RoomClient';
import { WorldVisualSim } from './WorldVisualSim';

export interface MultiplayerLaunchOpts {
  nickname: string;
  sandbox?: boolean;
}

const SANDBOX_PRESETS: Array<{ label: string; enemies: number; projectiles: number }> = [
  { label: '0/0', enemies: 0, projectiles: 0 },
  { label: '100', enemies: 100, projectiles: 100 },
  { label: '300', enemies: 300, projectiles: 300 },
  { label: '500', enemies: 500, projectiles: 500 },
  { label: '1k', enemies: 1000, projectiles: 1000 },
];

export class MultiplayerGameScene extends Phaser.Scene {
  private client: RoomClient | null = null;
  private metrics: NetworkMetrics | null = null;
  private entityRenderer: EntityRenderer | null = null;
  private inputSystem: InputSystem | null = null;
  private seq = 1;
  private worldW: number = MP_CONFIG.worldWidth;
  private worldH: number = MP_CONFIG.worldHeight;
  private statusEl: HTMLDivElement | null = null;
  private sandboxBar: HTMLDivElement | null = null;
  private menuBtn: HTMLButtonElement | null = null;
  private hud: Hud | null = null;
  private fullscreen: FullscreenToggle | null = null;
  private killFx: KillFx | null = null;
  private arena: ArenaBackdrop | null = null;
  private damageFlash: DamageFlash | null = null;
  private controlsHint: ControlsHint | null = null;
  private awaitingControlsHint = false;
  private lastLocalHp = 5;
  private localLevel = 1;
  private localKillsToward = 0;
  private localMaxHp = 5;
  private localShield = 0;
  private localOverdrive = false;
  private localQodanaRadius = 0;
  private sandboxMode = false;
  private enemyCount = 0;
  private projectileCount = 0;
  private lastStatus = '';
  /** True while WS is down / reconnecting — do not overwrite with “Room live”. */
  private reconnectStatus = false;
  /** Last wall time we sent PLAYER_INPUT (throttle to ~sim Hz). */
  private lastInputSentMs = 0;
  private lastSentMoveX = 0;
  private lastSentMoveY = 0;
  private readonly predictor = new LocalPlayerPredictor();
  private readonly visual = new WorldVisualSim();
  private lastAuthTick = -1;
  private hudDeadline = 0;
  private hudTimeLeft = 120;
  private deathEl: HTMLDivElement | null = null;
  private localDead = false;
  private respawnInMs = 0;
  private respawnSent = false;
  private readonly upgradeOverlay = new MpUpgradeOverlay();
  private lastServerTimeMs = 0;
  private matchOver = false;

  constructor() {
    super('Multiplayer');
  }

  preload(): void {
    BULLET.frames.forEach((path, index) => {
      const key = bulletFrameKey(index + 1);
      if (!this.textures.exists(key)) {
        this.load.image(key, path);
      }
    });
    preloadGameAudio(this);
  }

  create(): void {
    ensureLandscape(this.game);
    this.scene.stop('Menu');
    this.scene.stop('Game');
    this.scene.stop('Upgrade');
    this.scene.stop('GameOver');

    for (let i = 1; i <= BULLET.frameCount; i += 1) {
      if (this.textures.exists(bulletFrameKey(i))) {
        this.textures.get(bulletFrameKey(i)).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }
    if (!this.anims.exists(BULLET_ANIM) && this.textures.exists(bulletFrameKey(1))) {
      this.anims.create({
        key: BULLET_ANIM,
        frames: BULLET.frames.map((_, index) => ({ key: bulletFrameKey(index + 1) })),
        frameRate: BULLET.frameRate,
        repeat: -1,
      });
    }

    startBgm(this);

    const opts = (this.registry.get('mpLaunch') ?? {
      nickname: 'Pilot',
      sandbox: true,
    }) as MultiplayerLaunchOpts;

    this.sandboxMode = Boolean(opts.sandbox);
    this.cameras.main.setBackgroundColor(NEON.bg);
    this.worldW = MP_CONFIG.worldWidth;
    this.worldH = MP_CONFIG.worldHeight;
    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    // Same Solo arena look; ArenaBackdrop throttles + camera-culls the FX layer.
    this.arena = new ArenaBackdrop(this);
    this.arena.setGridDrift(false);
    this.arena.layout(this.worldW, this.worldH);
    this.damageFlash = new DamageFlash(this);
    this.damageFlash.layout(this.scale.width, this.scale.height);

    // Always track RTT/snap for the HUD; full overlay only in sandbox.
    this.metrics = new NetworkMetrics({ overlay: this.sandboxMode });
    this.client = new RoomClient(
      {
        onJoined: (info) => {
          this.worldW = info.worldWidth;
          this.worldH = info.worldHeight;
          this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
          this.entityRenderer?.setLocalPlayerId(info.playerId);
          this.visual.localPlayerId = info.playerId;
          this.predictor.reset();
          this.visual.reset();
          this.client?.buffer.clear();
          this.lastAuthTick = -1;
          this.reconnectStatus = false;
          this.hideDeathOverlay();
          this.clearBoothCoopQuery();
          this.setStatus(
            `Room ${info.roomId} · you #${info.playerId}${info.sandbox ? ' · SANDBOX' : ''}`,
          );
        },
        onPlayerDied: (info) => {
          if (info.playerId === this.client?.playerId) {
            this.localDead = true;
            this.respawnInMs = info.respawnInMs;
            this.respawnSent = false;
            this.visual.localMuzzle = null;
            const pose = this.predictor.snapshot();
            this.predictor.hardResync({
              x: pose.x,
              y: pose.y,
              vx: 0,
              vy: 0,
              hp: 0,
              flags: 2,
            });
            // Freeze camera + arena drift so the death wait is not a sliding grid.
            this.entityRenderer?.freezeFollow();
            this.arena?.setPaused(true);
            this.showDeathOverlay(info.score, info.kills, info.respawnInMs);
          }
        },
        onPlayerRespawned: (info) => {
          if (info.playerId === this.client?.playerId) {
            this.localDead = false;
            this.respawnInMs = 0;
            this.respawnSent = false;
            // Hard place at spawn — do NOT reset() to 0,0 (destroyed sprite + muzzle desync).
            this.predictor.hardResync({
              x: info.x,
              y: info.y,
              vx: 0,
              vy: 0,
              hp: this.localMaxHp,
              flags: 0,
            });
            this.visual.localMuzzle = {
              x: info.x,
              y: info.y,
              aimX: this.predictor.aimX,
              aimY: this.predictor.aimY,
            };
            this.arena?.setPaused(false);
            this.entityRenderer?.resumeFollowAt(info.x, info.y);
            this.hideDeathOverlay();
          }
        },
        onUpgradeAvailable: (info) => {
          if (info.playerId !== this.client?.playerId) {
            return;
          }
          this.upgradeOverlay.show(
            {
              level: info.level,
              choices: info.choices,
              expiresAtMs: info.expiresAtMs,
              serverTimeMs: info.serverTimeMs,
              localServerTimeMs: this.lastServerTimeMs || info.serverTimeMs,
            },
            (upgradeId) => this.client?.sendSelectUpgrade(upgradeId),
          );
        },
        onUpgradeAcquired: (info) => {
          if (info.playerId === this.client?.playerId) {
            this.localLevel = info.level;
            this.upgradeOverlay.hide();
          }
        },
        onMatchEnded: (info) => {
          this.matchOver = true;
          this.localDead = true;
          this.upgradeOverlay.hide();
          this.hideDeathOverlay();
          this.openSharedGameOver(info);
        },
        onError: (code, message) => {
          this.setStatus(`${code}: ${message}`);
        },
        onClose: () => {
          if (!this.matchOver) {
            this.reconnectStatus = true;
            this.setStatus('Disconnected · reconnecting…');
          }
        },
        onReconnecting: () => {
          if (!this.matchOver) {
            this.reconnectStatus = true;
            this.setStatus('Reconnecting…');
          }
        },
      },
      this.metrics ?? undefined,
    );
    this.entityRenderer = new EntityRenderer(this);
    // Lighter than Solo — co-op kill storms were hitching the main thread.
    this.killFx = new KillFx(this, {
      shardsPerBurst: 4,
      maxShards: 28,
      maxRings: 4,
      maxBurstsPerFrame: 3,
    });
    this.inputSystem = new InputSystem(this);
    this.inputSystem.setPadsEnabled(false);

    this.buildHudChrome();
    if (this.sandboxMode) {
      this.buildSandboxBar();
      this.inputSystem.setPadsEnabled(true);
    } else {
      this.awaitingControlsHint = true;
      this.setStatusVisible(false);
      this.controlsHint = new ControlsHint(this, () => {
        this.awaitingControlsHint = false;
        this.setStatusVisible(true);
        this.inputSystem?.setPadsEnabled(true);
        this.inputSystem?.resetPointers();
      });
    }

    const sandbox: SandboxConfig | undefined = this.sandboxMode
      ? {
          enabled: true,
          enemyCount: this.enemyCount,
          projectileCount: this.projectileCount,
        }
      : { enabled: false, enemyCount: 0, projectileCount: 0 };

    this.client.connect(opts.nickname, {
      sessionToken: readStoredMpSession(),
      sandbox,
    });

    this.scale.on('resize', this.onResize, this);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('pageshow', this.onPageShow);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.shutdownMp());
  }

  private readonly onResize = (): void => {
    this.inputSystem?.layout();
    this.inputSystem?.resetPointers();
    this.hud?.layout(this.scale.width);
    this.damageFlash?.layout(this.scale.width, this.scale.height);
    this.arena?.layout(this.worldW, this.worldH);
  };

  private readonly onVisibility = (): void => {
    if (document.hidden) {
      this.inputSystem?.resetPointers();
      return;
    }
    this.inputSystem?.layout();
    this.inputSystem?.resetPointers();
    this.client?.tryReconnect();
  };

  private readonly onPageShow = (): void => {
    this.inputSystem?.resetPointers();
    this.client?.tryReconnect();
  };

  /** Avoid auto re-join loops when returning to Menu after a booth QR session. */
  private clearBoothCoopQuery(): void {
    if (typeof location === 'undefined' || typeof history === 'undefined') {
      return;
    }
    try {
      const url = new URL(location.href);
      if (url.searchParams.get('play') !== 'coop') {
        return;
      }
      url.searchParams.delete('play');
      const next = `${url.pathname}${url.search}${url.hash}`;
      history.replaceState({}, '', next);
    } catch {
      // ignore
    }
  }

  update(_time: number, delta: number): void {
    const now = performance.now();
    this.metrics?.noteFrame(now);

    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }

    // Hitch frames used to advance ballistics/prediction by 100ms+ → visible skips.
    const dt = Math.min(delta, 50);

    if (!this.localDead) {
      this.arena?.update(dt);
    }
    this.damageFlash?.update(dt);

    let move =
      this.localDead || this.awaitingControlsHint
        ? { x: 0, y: 0 }
        : (this.inputSystem?.getMoveVector() ?? { x: 0, y: 0 });
    // Treat near-zero pad noise as a full stop (prevents idle self-walk).
    if (Math.hypot(move.x, move.y) < 0.2) {
      move = { x: 0, y: 0 };
    }
    const aim = this.inputSystem?.getAimVector() ?? { x: 1, y: 0 };

    // Predict every frame. Ship input at ~sim Hz, but flush immediately on
    // stop/start so the server does not keep coasting and yank the idle hull.
    if (this.client && this.inputSystem && !this.localDead && !this.awaitingControlsHint) {
      const moved =
        Math.abs(move.x - this.lastSentMoveX) > 0.12 ||
        Math.abs(move.y - this.lastSentMoveY) > 0.12;
      const stopped =
        (Math.abs(this.lastSentMoveX) > 0.01 || Math.abs(this.lastSentMoveY) > 0.01) &&
        move.x === 0 &&
        move.y === 0;
      const due = now - this.lastInputSentMs >= 1000 / MP_CONFIG.simHz;
      if (due || stopped || moved) {
        this.lastInputSentMs = now;
        this.lastSentMoveX = move.x;
        this.lastSentMoveY = move.y;
        this.client.sendInput(this.seq++, move.x, move.y, aim.x, aim.y);
      }
    }

    const localId = this.client?.playerId ?? null;
    if (!this.localDead) {
      this.predictor.setAim(aim.x, aim.y);
      this.predictor.step(move.x, move.y, dt);
    } else {
      this.visual.localMuzzle = null;
    }

    // Apply every buffered tick in order — not only newest. Delta spawns live on
    // one tick; skipping them left server enemies with no sprites (invisible kills).
    const pending = this.client?.buffer.snapshotsAfter(this.lastAuthTick) ?? [];
    const newest = pending.length > 0 ? pending[pending.length - 1]! : null;
    if (newest) {
      if (localId !== null) {
        const auth = newest.players.find((p) => p.id === localId);
        if (auth) {
          const authDead = (auth.flags & 2) !== 0;
          // Life events own respawn; ignore buffered "still dead" samples afterward.
          if (authDead && !this.localDead) {
            // keep spawn pose / muzzle from PLAYER_RESPAWNED
          } else {
            this.predictor.syncFromServer(auth);
            if (typeof auth.maxHp === 'number' && auth.maxHp > 0) {
              this.localMaxHp = auth.maxHp;
            }
            if (typeof auth.level === 'number') {
              this.localLevel = auth.level;
            }
            if (typeof auth.killsTowardLevel === 'number') {
              this.localKillsToward = auth.killsTowardLevel;
            }
            if (auth.hp < this.lastLocalHp && !authDead) {
              this.damageFlash?.pulse();
            }
            this.lastLocalHp = auth.hp;
            this.localShield = auth.shield ?? 0;
            this.localOverdrive = (auth.flags & 8) !== 0;
            this.localQodanaRadius =
              typeof auth.qodanaRadius === 'number' && auth.qodanaRadius > 0
                ? auth.qodanaRadius
                : 0;
            const wasLocalDead = this.localDead;
            this.localDead = authDead;
            this.respawnInMs = auth.respawnInMs ?? 0;
            if (authDead) {
              if (!wasLocalDead) {
                this.entityRenderer?.freezeFollow();
                this.arena?.setPaused(true);
                this.visual.localMuzzle = null;
              }
              this.showDeathOverlay(auth.kills * 10, auth.kills, this.respawnInMs);
              if (this.respawnInMs <= 0 && !this.respawnSent) {
                this.respawnSent = true;
                this.client?.sendRespawnRequest();
              }
            } else {
              if (wasLocalDead) {
                this.arena?.setPaused(false);
                this.entityRenderer?.resumeFollowAt(auth.x, auth.y);
              }
              this.hideDeathOverlay();
              this.respawnSent = false;
            }
          }
        }
      }

      let playedShot = false;
      for (const snap of pending) {
        this.lastAuthTick = snap.tick;
        // Muzzle must match post-sync pose before projectile spawns are consumed.
        if (this.predictor.isReady && !this.localDead) {
          const pred = this.predictor.snapshot();
          this.visual.localMuzzle = {
            x: pred.x,
            y: pred.y,
            aimX: pred.aimX,
            aimY: pred.aimY,
          };
        }
        this.visual.applySnapshot(snap);
        for (const fx of snap.combatFx ?? []) {
          if (fx.kind === 2) {
            this.killFx?.pulse(fx.x, fx.y, fx.radius, NEON_HEX.hot);
            this.killFx?.burst(fx.x, fx.y, NEON_HEX.hot);
          } else {
            this.killFx?.pulse(fx.x, fx.y, fx.radius, NEON_HEX.cyan);
          }
        }
        for (const kill of this.visual.drainKills()) {
          this.killFx?.burst(kill.x, kill.y, defForCode(kill.type).color);
        }
        if (
          !playedShot &&
          localId !== null &&
          !this.localDead &&
          snap.projectileSpawns?.some((p) => p.ownerId === localId)
        ) {
          playedShot = true;
          playBulletThrottled(this);
        }
      }

      this.entityRenderer?.setMarkedEnemyIds(newest.markedEnemyIds);
      this.entityRenderer?.setPoisonedEnemyIds(newest.poisonedEnemyIds);
      this.hudDeadline = newest.deadlineFill;
      this.hudTimeLeft = newest.timeLeft;
      this.lastServerTimeMs = newest.serverTimeMs;
      if (
        newest.roomState === 'RUNNING' &&
        !this.reconnectStatus &&
        (!this.lastStatus || this.lastStatus === 'Connecting…')
      ) {
        this.setStatus('Room live');
      }
    } else if (this.predictor.isReady && !this.localDead) {
      // Keep muzzle current on frames without a new snapshot.
      const pred = this.predictor.snapshot();
      this.visual.localMuzzle = {
        x: pred.x,
        y: pred.y,
        aimX: pred.aimX,
        aimY: pred.aimY,
      };
    }
    this.upgradeOverlay.tick(now);
    this.killFx?.update(dt);

    this.visual.step(dt);

    if (this.entityRenderer) {
      const players = this.visual.remotesOut();
      if (localId !== null && this.predictor.isReady) {
        const pred = this.predictor.snapshot();
        const localSnap = newest?.players.find((p) => p.id === localId);
        players.push({
          id: localId,
          x: pred.x,
          y: pred.y,
          aimX: pred.aimX,
          aimY: pred.aimY,
          hp: pred.hp,
          flags: pred.flags,
          kills: pred.kills,
          junieX: localSnap?.junieX,
          junieY: localSnap?.junieY,
          agents: localSnap?.agents,
          auraRadius: localSnap?.auraRadius,
          qodanaRadius: localSnap?.qodanaRadius ?? this.localQodanaRadius,
          shield: localSnap?.shield ?? this.localShield,
        });
      }
      const enemies = this.visual.enemiesOut();
      const projectiles = this.visual.projectilesOut();
      this.entityRenderer.sync(players, enemies, projectiles, dt);
    }

    if (this.hud && !this.sandboxMode && this.predictor.isReady) {
      const pred = this.predictor.snapshot();
      const need = killsRequiredForLevel(this.localLevel);
      const net = this.metrics?.snapshot(this.client?.buffer.size ?? 0);
      this.hud.update({
        hp: pred.hp,
        maxHp: this.localMaxHp,
        xpFill: need > 0 ? this.localKillsToward / need : 0,
        level: this.localLevel,
        score: pred.kills * 10,
        timeLeft: this.hudTimeLeft,
        deadlineFill: this.hudDeadline,
        shield: this.localShield,
        overdrive: this.localOverdrive,
        pingMs: net?.rttMs,
        snapHz: net?.snapshotHz,
        kbps: net?.inboundKbps,
        netQuality: net
          ? netQualityFrom(net.rttMs, net.snapshotHz, net.jitterMs)
          : undefined,
      });
    }

    this.metrics?.render(this.client?.buffer.size ?? 0);
  }

  private buildHudChrome(): void {
    if (!this.sandboxMode) {
      this.hud = new Hud();
      this.fullscreen = new FullscreenToggle(this.game, this.hud.fsSlot);
      this.menuBtn = document.createElement('button');
      this.menuBtn.type = 'button';
      this.menuBtn.className = 'kb-hud-icon-btn kb-menu-btn';
      this.menuBtn.setAttribute('aria-label', 'Menu');
      this.menuBtn.title = 'Menu';
      this.menuBtn.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" stroke-width="2.4" stroke-linecap="square" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
      this.menuBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.shutdownMp();
        this.scene.start('Menu');
      });
      this.hud.menuSlot.appendChild(this.menuBtn);
    } else {
      this.menuBtn = document.createElement('button');
      this.menuBtn.type = 'button';
      this.menuBtn.className = 'kb-hud-icon-btn kb-menu-btn';
      this.menuBtn.style.cssText = 'position:absolute;right:8px;bottom:8px;z-index:41;';
      this.menuBtn.setAttribute('aria-label', 'Menu');
      this.menuBtn.title = 'Menu';
      this.menuBtn.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" stroke-width="2.4" stroke-linecap="square" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
      this.menuBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.shutdownMp();
        this.scene.start('Menu');
      });
      getGameHost().appendChild(this.menuBtn);
    }

    this.statusEl = document.createElement('div');
    this.statusEl.className = 'kb-mp-status';
    this.statusEl.textContent = 'Connecting…';
    getGameHost().appendChild(this.statusEl);
  }

  private buildSandboxBar(): void {
    this.sandboxBar = document.createElement('div');
    this.sandboxBar.style.cssText =
      'position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:41;display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-width:90%;';
    for (const preset of SANDBOX_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kb-btn kb-btn-lime';
      btn.style.cssText = 'font-size:10px;padding:6px 8px;';
      btn.textContent = preset.label;
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this.enemyCount = preset.enemies;
        this.projectileCount = preset.projectiles;
        this.client?.sendSandboxConfig({
          enabled: true,
          enemyCount: preset.enemies,
          projectileCount: preset.projectiles,
        });
        this.setStatus(`Sandbox ents ${preset.enemies}/${preset.projectiles}`);
      });
      this.sandboxBar.appendChild(btn);
    }
    getGameHost().appendChild(this.sandboxBar);
  }

  private setStatus(text: string): void {
    if (this.statusEl && text !== this.lastStatus) {
      this.lastStatus = text;
      this.statusEl.textContent = text;
    }
  }

  private setStatusVisible(visible: boolean): void {
    if (this.statusEl) {
      this.statusEl.style.display = visible ? '' : 'none';
    }
  }

  private showDeathOverlay(score: number, kills: number, respawnInMs: number): void {
    if (!this.deathEl) {
      this.deathEl = document.createElement('div');
      this.deathEl.style.cssText = [
        'position:absolute',
        'inset:0',
        'z-index:45',
        'display:flex',
        'flex-direction:column',
        'align-items:center',
        'justify-content:center',
        'background:rgba(5,6,10,0.55)',
        'color:#ff6b9d',
        'font:14px "Share Tech Mono",monospace',
        'text-align:center',
        'gap:8px',
        'pointer-events:none',
      ].join(';');
      getGameHost().appendChild(this.deathEl);
    }
    const sec = Math.ceil(Math.max(0, respawnInMs) / 1000);
    this.deathEl.innerHTML =
      sec > 0
        ? `<div>DOWNED</div><div>Kills ${kills} · Score ${score}</div><div>Respawn in ${sec}s</div>`
        : `<div>DOWNED</div><div>Kills ${kills} · Score ${score}</div><div>Respawning…</div>`;
  }

  private hideDeathOverlay(): void {
    this.deathEl?.remove();
    this.deathEl = null;
  }

  private openSharedGameOver(info: {
    outcome: 'COMPLETED' | 'FAILED';
    timeLeft: number;
    deadlineFill: number;
    players: Array<{
      playerId: number;
      nickname: string;
      kills: number;
      score: number;
      deaths: number;
      level: number;
    }>;
  }): void {
    const localId = this.client?.playerId ?? null;
    const me = info.players.find((p) => p.playerId === localId) ?? info.players[0];
    const result = {
      saved: info.outcome === 'COMPLETED',
      kills: me?.kills ?? 0,
      score: me?.score ?? 0,
      timeLeft: info.timeLeft,
      deadlineFill: info.deadlineFill,
      reason: info.outcome === 'COMPLETED' ? ('deadline' as const) : ('time' as const),
      mode: 'coop' as const,
      roster: info.players.map((p) => ({
        nickname: p.nickname,
        kills: p.kills,
        score: p.score,
        deaths: p.deaths,
        level: p.level,
        you: p.playerId === localId,
      })),
    };
    this.registry.set('runResult', result);
    this.shutdownMp();
    this.scene.start('GameOver', result);
  }

  private shutdownMp(): void {
    this.scale.off('resize', this.onResize, this);
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('pageshow', this.onPageShow);
    this.predictor.reset();
    this.visual.reset();
    this.hideDeathOverlay();
    this.upgradeOverlay.hide();
    this.matchOver = false;
    this.client?.disconnect();
    this.client = null;
    this.metrics?.destroy();
    this.metrics = null;
    this.entityRenderer?.destroy();
    this.entityRenderer = null;
    this.killFx?.destroy();
    this.killFx = null;
    this.arena?.destroy();
    this.arena = null;
    this.damageFlash?.destroy();
    this.damageFlash = null;
    this.controlsHint?.destroy();
    this.controlsHint = null;
    this.awaitingControlsHint = false;
    this.inputSystem?.destroy();
    this.inputSystem = null;
    this.statusEl?.remove();
    this.statusEl = null;
    this.sandboxBar?.remove();
    this.sandboxBar = null;
    this.menuBtn?.remove();
    this.menuBtn = null;
    this.fullscreen?.destroy();
    this.fullscreen = null;
    this.hud?.destroy();
    this.hud = null;
  }
}
