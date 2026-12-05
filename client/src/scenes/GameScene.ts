/**
 * GameScene — arena loop MVP-1…5: move, shoot, spawn, HUD, upgrades, win/lose.
 */
import Phaser from 'phaser';
import type { UpgradeId } from '@kill-build/shared';
import { Player } from '../entities/Player';
import { Bullet } from '../entities/Bullet';
import { Bug } from '../entities/Bug';
import { TechDebt } from '../entities/TechDebt';
import { JunieDrone } from '../entities/JunieDrone';
import { InputSystem } from '../systems/input';
import { CombatSystem } from '../systems/combat';
import { SpawnSystem } from '../systems/spawn';
import { RunTimer } from '../systems/timer';
import {
  applyBulletHit,
  applyContactHit,
  ContactCooldown,
} from '../systems/collision';
import { createInitialRunState, draftProgression, type RunState } from '../systems/runState';
import { registerKill } from '../systems/progression';
import { computeScore } from '../systems/scoring';
import { GAME } from '../config/constants';
import { NEON, NEON_HEX, neonPixel } from '../config/theme';
import { ControlsHint } from '../ui/ControlsHint';
import { ensureLandscape } from '../ui/forceLandscape';
import { FullscreenToggle } from '../ui/FullscreenToggle';
import { Hud } from '../ui/Hud';
import { applyUpgrade } from '../upgrades/apply';
import { pierceLeftFromIdea } from '../upgrades/idea';
import { junieCanShoot, junieEnabled, junieFireRateMs } from '../upgrades/junie';

export interface RunResult {
  saved: boolean;
  kills: number;
  timeLeft: number;
  deadlineFill: number;
  score: number;
  reason: 'deadline' | 'hp' | 'time';
}

export class GameScene extends Phaser.Scene {
  /** Public for Playwright/dev hooks. */
  player!: Player;
  run!: RunState;

  private inputSystem!: InputSystem;
  /** Public for Playwright/dev hooks. */
  combat!: CombatSystem;
  /** Public for Playwright/dev hooks. */
  spawn!: SpawnSystem;
  private timer!: RunTimer;
  private hud!: Hud;
  private fullscreen: FullscreenToggle | undefined;
  private controlsHint: ControlsHint | undefined;
  private drone: JunieDrone | null = null;
  private contactCd = new ContactCooldown();
  private ended = false;
  private upgrading = false;
  /** True until the first-run controls overlay is dismissed. */
  private awaitingControlsHint = true;
  private wiredEnemies = new WeakSet<object>();
  private arenaGrid: Phaser.GameObjects.Graphics | undefined;
  private arenaFill: Phaser.GameObjects.Rectangle | undefined;
  private arenaInner: Phaser.GameObjects.Rectangle | undefined;
  private menuBtn: Phaser.GameObjects.Text | undefined;
  private worldW = 2400;
  private worldH = 1400;
  private systemsShutdown = false;

  constructor() {
    super('Game');
  }

  create(): void {
    ensureLandscape(this.game);
    this.scene.stop('Menu');
    this.scene.stop('GameOver');
    this.scene.stop('Upgrade');
    const { width, height } = this.scale;
    this.ended = false;
    this.upgrading = false;
    this.awaitingControlsHint = true;
    this.systemsShutdown = false;
    this.drone = null;
    this.wiredEnemies = new WeakSet<object>();
    this.run = createInitialRunState();
    this.run.phase = 'playing';

    this.worldW = Math.max(GAME.worldMinWidth, Math.round(width * GAME.worldScale));
    this.worldH = Math.max(GAME.worldMinHeight, Math.round(height * GAME.worldScale));

    this.cameras.main.setBackgroundColor(NEON.bg);
    this.layoutArena(this.worldW, this.worldH);

    this.player = new Player(this, this.worldW / 2, this.worldH / 2);
    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    // Hard follow + no roundPixels — soft lerp + rounding caused visible vibration.
    this.cameras.main.startFollow(this.player.body, true, 1, 1);
    this.cameras.main.setRoundPixels(false);

    this.inputSystem = new InputSystem(this);
    this.inputSystem.setPadsEnabled(false);
    this.combat = new CombatSystem(this, this.run.player.fireRateMs);
    this.spawn = new SpawnSystem(this);
    this.timer = new RunTimer(this.run.timeLeft);
    this.hud = new Hud(this);
    this.fullscreen = new FullscreenToggle(this.game);

    // Seed a few enemies so the booth never waits on the first interval.
    this.spawn.spawnBug();
    this.spawn.spawnBug();
    this.spawn.spawnTechDebt();
    this.wireNewEnemies();

    this.hud.update(this.hudModel());

    this.menuBtn = this.add
      .text(
        width / 2,
        height - 22,
        'MENU',
        neonPixel(
          {
            fontSize: '12px',
            color: NEON.cyan,
            backgroundColor: NEON.panel,
            padding: { x: 14, y: 10 },
          },
          'cyan',
        ),
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });

    this.menuBtn.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      this.goToMenu();
    });

    this.controlsHint = new ControlsHint(this, () => {
      this.awaitingControlsHint = false;
      this.controlsHint = undefined;
      this.inputSystem.setPadsEnabled(true);
    });

    this.scale.on('resize', this.onResize, this);
    this.events.on('resume', this.onSceneResume, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onResize, this);
      this.events.off('resume', this.onSceneResume, this);
      this.shutdownSystems();
    });
  }

  private goToMenu(): void {
    if (this.ended) {
      return;
    }
    // Stop the loop before tearing systems down (avoids update-on-destroyed crash).
    this.ended = true;
    this.shutdownSystems();
    this.scene.stop('Upgrade');
    this.scene.start('Menu');
  }

  private onResize(gameSize: Phaser.Structs.Size): void {
    const width = gameSize.width;
    const height = gameSize.height;
    if (width < 2 || height < 2) {
      return;
    }
    // Viewport only — world/arena stays fixed for the run; camera keeps following.
    this.cameras.main.setSize(width, height);
    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    this.inputSystem?.layout();
    this.hud?.layout(width);
    this.menuBtn?.setPosition(width / 2, height - 22);
  }

  /** Build the large world arena (world coords, not viewport). */
  private layoutArena(worldW: number, worldH: number): void {
    const inset = GAME.arenaInset;
    const playW = Math.max(1, worldW - inset * 2);
    const playH = Math.max(1, worldH - inset * 2);
    this.physics.world.setBounds(inset, inset, playW, playH);

    this.arenaGrid?.destroy();
    this.arenaFill?.destroy();
    this.arenaInner?.destroy();

    const grid = this.add.graphics().setDepth(-2);
    const step = 56;
    // Cyan-only grid, kept light so it pans without noise.
    grid.lineStyle(1, NEON_HEX.cyan, 0.28);
    for (let x = inset; x <= worldW - inset; x += step) {
      grid.lineBetween(x, inset, x, worldH - inset);
    }
    for (let y = inset; y <= worldH - inset; y += step) {
      grid.lineBetween(inset, y, worldW - inset, y);
    }
    this.arenaGrid = grid;

    this.arenaFill = this.add
      .rectangle(worldW / 2, worldH / 2, playW, playH, NEON_HEX.arena, 0.4)
      .setStrokeStyle(2, NEON_HEX.cyan, 0.75)
      .setDepth(-1);
    this.arenaInner = this.add
      .rectangle(worldW / 2, worldH / 2, Math.max(1, playW - 10), Math.max(1, playH - 10), NEON_HEX.bg, 0)
      .setStrokeStyle(1, NEON_HEX.cyan, 0.25)
      .setDepth(-1);
  }

  /** Called from UpgradeScene after a card tap. */
  onUpgradePicked(id: UpgradeId): void {
    this.run = applyUpgrade(this.run, id);
    this.syncStatsFromRun();
    this.ensureDrone();
    this.run.phase = 'playing';
    this.upgrading = false;
  }

  update(_time: number, delta: number): void {
    if (this.ended || this.upgrading || this.awaitingControlsHint) {
      return;
    }

    const dir = this.inputSystem.getMoveVector();
    this.player.setVelocity(dir.x * this.player.moveSpeed, dir.y * this.player.moveSpeed);

    const aim = this.inputSystem.getAimVector();
    this.player.setFacing(aim.x, aim.y);

    this.timer.update(delta);
    this.run.timeLeft = this.timer.timeLeft;

    this.spawn.update(delta);
    this.wireNewEnemies();
    this.spawn.chaseAll(this.player.x, this.player.y);

    const pv = this.player.getVelocity();
    const bullet = this.combat.update(delta, {
      x: this.player.x,
      y: this.player.y,
      damage: this.player.damage,
      facingX: this.player.facingX,
      facingY: this.player.facingY,
      vx: pv.x,
      vy: pv.y,
      pierceLeft: pierceLeftFromIdea(this.run),
    });
    if (bullet) {
      this.wireBulletHits(bullet);
    }

    if (this.drone) {
      const droneBullet = this.drone.update(delta, this.spawn.getCombatTargets(), this);
      if (droneBullet) {
        this.combat.trackBullet(droneBullet);
        this.wireBulletHits(droneBullet);
      }
    }

    this.run.player.hp = this.player.hp;
    this.run.player.x = this.player.x;
    this.run.player.y = this.player.y;
    this.hud.update(this.hudModel());

    if (this.run.deadlineFill >= 1) {
      this.endRun(true, 'deadline');
      return;
    }
    if (this.player.hp <= 0) {
      this.endRun(false, 'hp');
      return;
    }
    if (this.timer.isExpired) {
      this.endRun(this.run.deadlineFill >= 1, 'time');
    }
  }

  private onSceneResume(): void {
    if (this.ended) {
      return;
    }
    this.upgrading = false;
    if (this.run.phase === 'upgrade') {
      this.run.phase = 'playing';
    }
    this.syncStatsFromRun();
    this.ensureDrone();
  }

  private syncStatsFromRun(): void {
    this.player.moveSpeed = this.run.player.moveSpeed;
    this.player.damage = this.run.player.damage;
    this.combat.setFireRate(this.run.player.fireRateMs);
    if (this.drone) {
      this.drone.setFireRate(junieFireRateMs(this.run));
      this.drone.setCanShoot(junieCanShoot(this.run));
    }
  }

  private ensureDrone(): void {
    if (!junieEnabled(this.run)) {
      return;
    }
    if (!this.drone) {
      this.drone = new JunieDrone(this, junieFireRateMs(this.run));
      // Child of player root → orbit stays locked while camera follows (no vibration).
      this.player.body.add(this.drone.body);
    }
    this.drone.setFireRate(junieFireRateMs(this.run));
    this.drone.setCanShoot(junieCanShoot(this.run));
  }

  private openUpgradeSelect(): void {
    if (this.upgrading || this.ended) {
      return;
    }
    this.upgrading = true;
    this.run.phase = 'upgrade';
    this.player.setVelocity(0, 0);
    this.spawn.chaseAll(this.player.x, this.player.y);
    for (const entry of this.spawn.getLiveEnemies()) {
      entry.entity.setVelocity(0, 0);
    }

    this.registry.set('upgradeRun', this.run);
    this.scene.pause('Game');
    this.scene.launch('Upgrade', { run: this.run });
  }

  private hudModel() {
    const xpFill =
      draftProgression.killsPerLevel > 0
        ? this.run.killsTowardLevel / draftProgression.killsPerLevel
        : 0;
    return {
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      xpFill,
      level: this.run.level,
      score: computeScore({
        kills: this.run.kills,
        timeLeft: this.run.timeLeft,
        saved: false,
      }),
      timeLeft: this.run.timeLeft,
      deadlineFill: this.run.deadlineFill,
    };
  }

  private wireNewEnemies(): void {
    for (const entry of this.spawn.getLiveEnemies()) {
      if (this.wiredEnemies.has(entry.entity)) {
        continue;
      }
      this.wiredEnemies.add(entry.entity);
      this.physics.add.overlap(this.player.body, entry.entity.body, () => {
        this.onEnemyContact(entry.entity);
      });
    }
  }

  private onEnemyContact(enemy: Bug | TechDebt): void {
    if (this.ended || this.upgrading || !enemy.body.active) {
      return;
    }
    if (!this.contactCd.tryHit(this.time.now, 500)) {
      return;
    }
    const result = applyContactHit(this.player.hp, enemy.damage);
    this.player.hp = result.hp;
  }

  private wireBulletHits(bullet: Bullet): void {
    for (const entry of this.spawn.getLiveEnemies()) {
      const enemy = entry.entity;
      this.physics.add.overlap(bullet.body, enemy.body, () => {
        if (this.ended || this.upgrading || !bullet.body.active || !enemy.body.active) {
          return;
        }
        if (bullet.alreadyHit(enemy)) {
          return;
        }
        bullet.markHit(enemy);

        const hit = applyBulletHit(bullet, enemy);
        if (hit.bulletGone) {
          this.combat.forgetBullet(bullet);
        }
        if (hit.killed) {
          this.spawn.removeEntity(enemy);
          const kill = registerKill(this.run);
          this.run = kill.state;
          if (kill.leveledUp) {
            this.openUpgradeSelect();
          } else {
            this.run.phase = 'playing';
          }
        } else {
          enemy.syncHealthBar();
        }
      });
    }
  }

  private endRun(saved: boolean, reason: RunResult['reason']): void {
    if (this.ended) {
      return;
    }
    this.ended = true;
    this.run.phase = 'gameover';
    this.player.setVelocity(0, 0);
    this.shutdownSystems();

    const result: RunResult = {
      saved,
      kills: this.run.kills,
      timeLeft: this.run.timeLeft,
      deadlineFill: this.run.deadlineFill,
      score: computeScore({
        kills: this.run.kills,
        timeLeft: this.run.timeLeft,
        saved,
      }),
      reason,
    };
    this.registry.set('runResult', result);
    this.scene.stop('Menu');
    this.scene.stop('Upgrade');
    this.scene.start('GameOver', result);
  }

  private shutdownSystems(): void {
    if (this.systemsShutdown) {
      return;
    }
    this.systemsShutdown = true;
    this.drone?.destroy();
    this.drone = null;
    this.combat?.destroy();
    this.spawn?.destroy();
    this.hud?.destroy();
    this.inputSystem?.destroy();
    this.controlsHint?.destroy();
    this.controlsHint = undefined;
    this.fullscreen?.destroy();
    this.fullscreen = undefined;
  }
}
