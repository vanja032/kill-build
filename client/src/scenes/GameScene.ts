/**
 * GameScene — arena loop: move, shoot, spawn, HUD, unique upgrades, win/lose.
 */
import Phaser from 'phaser';
import type { UpgradeId } from '@kill-build/shared';
import { GAME, PLAYER, UPGRADES } from '../config/constants';
import { NEON, NEON_HEX } from '../config/theme';
import { AirAgent } from '../entities/AirAgent';
import { preloadGameAudio, startBgm } from '../audio/GameAudio';
import { Bullet, BULLET, BULLET_ANIM, bulletFrameKey } from '../entities/Bullet';
import type { Enemy } from '../entities/Enemy';
import { JunieDrone } from '../entities/JunieDrone';
import { Player } from '../entities/Player';
import { ProductionError } from '../entities/ProductionError';
import { ScopeCreep } from '../entities/ScopeCreep';
import {
  applyBulletHit,
  applyContactHit,
  ContactCooldown,
} from '../systems/collision';
import { CombatSystem } from '../systems/combat';
import { InputSystem } from '../systems/input';
import { killsRequiredForLevel, registerKill } from '../systems/progression';
import { createInitialRunState, type RunState } from '../systems/runState';
import { computeScore } from '../systems/scoring';
import { SpawnSystem } from '../systems/spawn';
import { RunTimer } from '../systems/timer';
import { ControlsHint } from '../ui/ControlsHint';
import { ensureLandscape } from '../ui/forceLandscape';
import { FullscreenToggle } from '../ui/FullscreenToggle';
import { Hud } from '../ui/Hud';
import { ArenaBackdrop } from '../visuals/ArenaBackdrop';
import { DamageFlash } from '../visuals/DamageFlash';
import { KillFx } from '../visuals/KillFx';
import { applyUpgrade } from '../upgrades/apply';
import { clionOverdriveEnabled } from '../upgrades/clion';
import { pierceLeftFromIdea } from '../upgrades/idea';
import {
  junieCanShoot,
  junieEnabled,
  junieFireRateMs,
  junieMultiTarget,
} from '../upgrades/junie';

export interface RunResult {
  saved: boolean;
  kills: number;
  timeLeft: number;
  deadlineFill: number;
  score: number;
  reason: 'deadline' | 'hp' | 'time';
}

interface PoisonState {
  until: number;
  dps: number;
}

export class GameScene extends Phaser.Scene {
  player!: Player;
  run!: RunState;

  private inputSystem!: InputSystem;
  combat!: CombatSystem;
  spawn!: SpawnSystem;
  private timer!: RunTimer;
  private hud!: Hud;
  private fullscreen: FullscreenToggle | undefined;
  private controlsHint: ControlsHint | undefined;
  private drone: JunieDrone | null = null;
  private agents: AirAgent[] = [];
  private contactCd = new ContactCooldown();
  /** While now < value, enemy keeps rebound velocity and does not re-chase into the player. */
  private enemyReboundUntil = new WeakMap<object, number>();
  private ended = false;
  private upgrading = false;
  /** Level-ups queued so AoE (explode/pulse) is not truncated mid-blast. */
  private pendingLevelUps = 0;
  private awaitingControlsHint = true;
  private openingSeeded = false;
  private wiredEnemies = new WeakSet<object>();
  private droneHitAt = new WeakMap<object, number>();
  private poison = new WeakMap<object, PoisonState>();
  private markedEnemy: Enemy | null = null;
  private overdriveUntil = 0;
  private overdriveReadyAt = 0;
  private teamcityAt = 0;
  private regenAcc = 0;
  private auraAcc = 0;
  private arena: ArenaBackdrop | undefined;
  private killFx: KillFx | undefined;
  private damageFlash: DamageFlash | undefined;
  private menuBtn: HTMLButtonElement | undefined;
  private worldW = 2400;
  private worldH = 1400;
  private systemsShutdown = false;
  private runElapsedMs = 0;

  constructor() {
    super('Game');
  }

  preload(): void {
    BULLET.frames.forEach((path, index) => {
      this.load.image(bulletFrameKey(index + 1), path);
    });
    preloadGameAudio(this);
  }

  create(): void {
    for (let i = 1; i <= BULLET.frameCount; i += 1) {
      this.textures.get(bulletFrameKey(i)).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    if (!this.anims.exists(BULLET_ANIM)) {
      this.anims.create({
        key: BULLET_ANIM,
        frames: BULLET.frames.map((_, index) => ({ key: bulletFrameKey(index + 1) })),
        frameRate: BULLET.frameRate,
        repeat: -1,
      });
    }
    ensureLandscape(this.game);
    startBgm(this);
    this.scene.stop('Menu');
    this.scene.stop('GameOver');
    this.scene.stop('Upgrade');
    const { width, height } = this.scale;
    this.ended = false;
    this.upgrading = false;
    this.pendingLevelUps = 0;
    this.awaitingControlsHint = true;
    this.openingSeeded = false;
    this.systemsShutdown = false;
    this.drone = null;
    this.agents = [];
    this.wiredEnemies = new WeakSet<object>();
    this.poison = new WeakMap<object, PoisonState>();
    this.markedEnemy = null;
    this.runElapsedMs = 0;
    this.run = createInitialRunState();
    this.run.phase = 'playing';

    this.worldW = Math.max(GAME.worldMinWidth, Math.round(width * GAME.worldScale));
    this.worldH = Math.max(GAME.worldMinHeight, Math.round(height * GAME.worldScale));

    this.cameras.main.setBackgroundColor(NEON.bg);
    this.layoutArena(this.worldW, this.worldH);

    this.player = new Player(this, this.worldW / 2, this.worldH / 2);
    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    this.cameras.main.startFollow(this.player.body, true, 1, 1);
    // Integer scroll reduces neon-grid shimmer when enemies first enter view.
    this.cameras.main.setRoundPixels(true);

    this.inputSystem = new InputSystem(this);
    this.inputSystem.setPadsEnabled(false);
    this.combat = new CombatSystem(this, this.run.player.fireRateMs);
    this.spawn = new SpawnSystem(this);
    this.timer = new RunTimer(this.run.timeLeft);
    this.hud = new Hud(this);
    this.fullscreen = new FullscreenToggle(this.game, this.hud.fsSlot);

    // Opening wave seeds after the controls hint so frozen enemies do not
    // all lurch into motion in one frame when gameplay unpauses.
    this.hud.update(this.hudModel());

    this.menuBtn = document.createElement('button');
    this.menuBtn.type = 'button';
    this.menuBtn.className = 'kb-hud-icon-btn kb-menu-btn';
    this.menuBtn.setAttribute('aria-label', 'Menu');
    this.menuBtn.title = 'Menu';
    this.menuBtn.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" stroke-width="2.4" stroke-linecap="square" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    // Activate on pointerdown — preventDefault here would suppress the click event.
    this.menuBtn.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
      this.goToMenu();
    });
    this.hud.menuSlot.appendChild(this.menuBtn);

    this.controlsHint = new ControlsHint(this, () => {
      this.awaitingControlsHint = false;
      this.controlsHint = undefined;
      this.inputSystem.setPadsEnabled(true);
      this.seedOpeningIfNeeded();
    });

    this.scale.on('resize', this.onResize, this);
    this.events.on('resume', this.onSceneResume, this);
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.onPostUpdate, this);
    this.game.events.on('kb-fullscreen-change', this.onFullscreenChange, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.onResize, this);
      this.events.off('resume', this.onSceneResume, this);
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.onPostUpdate, this);
      this.game.events.off('kb-fullscreen-change', this.onFullscreenChange, this);
      this.shutdownSystems();
    });
  }

  private seedOpeningIfNeeded(): void {
    if (this.openingSeeded || this.ended || !this.spawn) {
      return;
    }
    this.openingSeeded = true;
    this.spawn.seedOpeningWave();
    this.wireNewEnemies();
  }

  private onPostUpdate = (): void => {
    if (this.ended || this.systemsShutdown || !this.spawn) {
      return;
    }
    this.spawn.syncAllHealthBars();
    this.flushPendingLevelUps();
  };

  private onFullscreenChange = (): void => {
    // Defer past browser fullscreen layout so pad hit areas match the new size.
    const relayout = () => {
      if (this.ended || !this.inputSystem) {
        return;
      }
      ensureLandscape(this.game);
      this.inputSystem.layout();
      this.inputSystem.resetPointers();
    };
    window.setTimeout(relayout, 50);
    window.setTimeout(relayout, 250);
  };

  private goToMenu(): void {
    if (this.ended) {
      return;
    }
    this.ended = true;
    this.shutdownSystems();
    this.scene.stop('Upgrade');
    const game = this.game;
    window.setTimeout(() => {
      game.scene.start('Menu');
    }, 50);
  }

  private onResize(gameSize: Phaser.Structs.Size): void {
    const width = gameSize.width;
    const height = gameSize.height;
    if (width < 2 || height < 2) {
      return;
    }
    this.cameras.main.setSize(width, height);
    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    this.damageFlash?.layout(width, height);
    this.inputSystem?.layout();
    this.inputSystem?.resetPointers();
    this.hud?.layout(width);
  }

  private layoutArena(worldW: number, worldH: number): void {
    const inset = GAME.arenaInset;
    const playW = Math.max(1, worldW - inset * 2);
    const playH = Math.max(1, worldH - inset * 2);
    this.physics.world.setBounds(inset, inset, playW, playH);

    this.arena?.destroy();
    this.arena = new ArenaBackdrop(this);
    this.arena.layout(worldW, worldH);
    if (!this.killFx) {
      this.killFx = new KillFx(this);
    }
    if (!this.damageFlash) {
      this.damageFlash = new DamageFlash(this);
    }
    this.damageFlash.layout(this.scale.width, this.scale.height);
  }

  onUpgradePicked(id: UpgradeId): void {
    this.run = applyUpgrade(this.run, id);
    if (this.run.powers.pendingHeal > 0) {
      this.player.hp = Math.min(
        this.player.maxHp,
        this.player.hp + this.run.powers.pendingHeal,
      );
      this.run.powers.pendingHeal = 0;
    }
    this.player.hp = Math.min(this.player.maxHp, this.player.hp);
    this.run.player.hp = this.player.hp;
    this.syncStatsFromRun();
    this.ensureDrone();
    this.ensureAgents();
    this.run.phase = 'playing';
    this.upgrading = false;
  }

  update(_time: number, delta: number): void {
    this.damageFlash?.update(delta);
    if (this.ended) {
      return;
    }
    // Keep the arena animating under the controls hint so unpause does not hitch.
    if (this.awaitingControlsHint || this.upgrading) {
      this.arena?.update(delta);
      return;
    }

    this.runElapsedMs += delta;
    this.arena?.update(delta);
    this.killFx?.update(delta);
    this.spawn.setDifficulty(this.run.level, this.runElapsedMs);

    const dir = this.inputSystem.getMoveVector();
    this.player.applyMove(dir.x, dir.y, delta);

    const aim = this.inputSystem.getAimVector();
    this.player.setFacing(aim.x, aim.y);

    this.timer.update(delta);
    this.run.timeLeft = this.timer.timeLeft;

    this.spawn.update(delta);
    this.spawn.tickAll(delta, this.player.x, this.player.y);
    this.handleFuses();
    this.wireNewEnemies();
    this.spawn.chaseAll(this.player.x, this.player.y, {
      nowMs: this.time.now,
      skipUntil: this.enemyReboundUntil,
    });

    this.tickPowers(delta);

    const fireRate = this.effectiveFireRate();
    this.combat.setFireRate(fireRate);

    let damage = this.player.damage;
    if (Math.random() < this.run.powers.critChance) {
      damage = Math.max(1, Math.round(damage * this.run.powers.critMult));
    }

    const pv = this.player.getVelocity();
    const bullets = this.combat.update(delta, {
      x: this.player.x,
      y: this.player.y,
      damage,
      facingX: this.player.facingX,
      facingY: this.player.facingY,
      vx: pv.x,
      vy: pv.y,
      pierceLeft: pierceLeftFromIdea(this.run),
      parallelExtra: this.run.powers.parallelExtra,
      multidir: this.run.powers.multidir,
      burstCount: this.run.powers.burstCount,
    });
    for (const bullet of bullets) {
      this.wireBulletHits(bullet);
    }

    if (this.drone) {
      const droneShots = this.drone.update(delta, this.spawn.getCombatTargets(), this);
      for (const shot of droneShots) {
        this.combat.trackBullet(shot);
        this.wireBulletHits(shot);
      }
      this.applyDroneContact(this.time.now);
    }

    for (const agent of this.agents) {
      const shot = agent.update(
        delta,
        this.spawn.getCombatTargets(),
        this.player.x,
        this.player.y,
      );
      if (shot) {
        this.combat.trackBullet(shot);
        this.wireBulletHits(shot);
      }
    }

    this.refreshYoutrackMark();
    this.tickPoison(delta);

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

  private effectiveFireRate(): number {
    let ms = this.run.player.fireRateMs;
    const now = this.time.now;
    if (clionOverdriveEnabled(this.run)) {
      if (now >= this.overdriveReadyAt && now >= this.overdriveUntil) {
        this.overdriveUntil = now + UPGRADES.clionOverdriveMs;
        this.overdriveReadyAt =
          this.overdriveUntil + UPGRADES.clionOverdriveCooldownMs * this.run.powers.cooldownMul;
      }
      if (now < this.overdriveUntil) {
        ms *= UPGRADES.clionOverdriveFireFactor;
      }
    }
    return Math.max(80, Math.round(ms));
  }

  private tickPowers(delta: number): void {
    const p = this.run.powers;
    if (p.regen) {
      this.regenAcc += delta;
      if (this.regenAcc >= 1000) {
        this.regenAcc -= 1000;
        const heal = UPGRADES.dotmemoryRegenPerSec * Math.max(1, p.regenStacks);
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
      }
    }

    if (p.aura) {
      this.auraAcc += delta;
      if (this.auraAcc >= 250) {
        this.auraAcc = 0;
        const radius = UPGRADES.webstormAuraRadius * (1 + 0.15 * (p.auraStacks - 1));
        const dmg = UPGRADES.webstormAuraDps * 0.25 * Math.max(1, p.auraStacks);
        for (const entry of [...this.spawn.getLiveEnemies()]) {
          const d = Phaser.Math.Distance.Between(
            this.player.x,
            this.player.y,
            entry.entity.x,
            entry.entity.y,
          );
          if (d <= radius) {
            this.hurtEnemy(entry.entity, dmg);
          }
        }
      }
    }

    if (p.teamcityPulse) {
      const gap = UPGRADES.teamcityPulseMs * p.cooldownMul * (1 - 0.08 * (p.pulseStacks - 1));
      if (this.time.now >= this.teamcityAt) {
        this.teamcityAt = this.time.now + gap;
        this.pulseExplosion(
          this.player.x,
          this.player.y,
          UPGRADES.teamcityPulseRadius,
          UPGRADES.teamcityPulseDamage * Math.max(1, p.pulseStacks),
          NEON_HEX.cyan,
        );
      }
    }
  }

  private tickPoison(delta: number): void {
    const now = this.time.now;
    for (const entry of [...this.spawn.getLiveEnemies()]) {
      const state = this.poison.get(entry.entity);
      if (!state || now > state.until) {
        continue;
      }
      this.hurtEnemy(entry.entity, state.dps * (delta / 1000));
    }
  }

  private handleFuses(): void {
    for (const entry of [...this.spawn.getLiveEnemies()]) {
      if (entry.entity instanceof ProductionError && entry.entity.fused) {
        const x = entry.entity.x;
        const y = entry.entity.y;
        entry.entity.destroy();
        this.spawn.removeEntity(entry.entity);
        this.pulseExplosion(x, y, 90, 2);
        const hit = applyContactHit(this.player.hp, 2 * this.run.powers.damageTakenMul);
        this.applyPlayerDamage(2);
        void hit;
      }
    }
  }

  private pulseExplosion(
    x: number,
    y: number,
    radius: number,
    damage: number,
    color: number = NEON_HEX.hot,
  ): void {
    this.killFx?.pulse(x, y, radius, color);
    for (const entry of [...this.spawn.getLiveEnemies()]) {
      const d = Phaser.Math.Distance.Between(x, y, entry.entity.x, entry.entity.y);
      if (d <= radius) {
        this.hurtEnemy(entry.entity, damage);
      }
    }
  }

  private refreshYoutrackMark(): void {
    if (!this.run.powers.youtrackMark) {
      this.markedEnemy = null;
      return;
    }
    if (this.markedEnemy && this.markedEnemy.body.active) {
      return;
    }
    let best: Enemy | null = null;
    let score = -1;
    for (const entry of this.spawn.getLiveEnemies()) {
      const s = entry.entity.hp + entry.entity.body.displayWidth;
      if (s > score) {
        score = s;
        best = entry.entity;
      }
    }
    this.markedEnemy = best;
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
    this.ensureAgents();
    this.flushPendingLevelUps();
  }

  private flushPendingLevelUps(): void {
    if (this.pendingLevelUps <= 0 || this.upgrading || this.ended) {
      return;
    }
    this.pendingLevelUps -= 1;
    this.openUpgradeSelect();
  }

  private syncStatsFromRun(): void {
    this.player.moveSpeed = this.run.player.moveSpeed;
    this.player.damage = this.run.player.damage;
    this.combat.setFireRate(this.run.player.fireRateMs);
    if (this.drone) {
      this.drone.setFireRate(junieFireRateMs(this.run));
      this.drone.setCanShoot(junieCanShoot(this.run));
      this.drone.setMultiTarget(junieMultiTarget(this.run));
    }
  }

  private ensureDrone(): void {
    if (!junieEnabled(this.run)) {
      return;
    }
    if (!this.drone) {
      this.drone = new JunieDrone(this, junieFireRateMs(this.run));
      this.player.body.add(this.drone.body);
    }
    this.drone.setFireRate(junieFireRateMs(this.run));
    this.drone.setCanShoot(junieCanShoot(this.run));
    this.drone.setMultiTarget(junieMultiTarget(this.run));
  }

  private ensureAgents(): void {
    const want = Math.min(UPGRADES.air.maxAgents, this.run.powers.airAgents);
    const fireMs = UPGRADES.air.fireRateMs * this.run.powers.cooldownMul;
    while (this.agents.length < want) {
      const a = new AirAgent(
        this,
        this.player.x + (Math.random() - 0.5) * 40,
        this.player.y + (Math.random() - 0.5) * 40,
        fireMs,
      );
      this.agents.push(a);
    }
    for (const a of this.agents) {
      a.setFireRate(fireMs);
    }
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
    const need = killsRequiredForLevel(this.run.level);
    const xpFill = need > 0 ? this.run.killsTowardLevel / need : 0;
    return {
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      shield: this.run.player.shield,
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
      this.wireEnemyPlayerCollision(entry.entity);
    }
  }

  /** Solid edge bump + contact damage; enemies draw above the player cube. */
  private wireEnemyPlayerCollision(enemy: Enemy): void {
    enemy.body.setDepth(5);
    const enemyBody = enemy.body.body as Phaser.Physics.Arcade.Body | null;
    if (enemyBody) {
      // No arcade bounce — ice-shove only once visuals meet at the rim.
      enemyBody.setBounce(0, 0);
      enemyBody.setImmovable(false);
      const w = Math.max(8, enemy.body.displayWidth * 0.88);
      const h = Math.max(8, enemy.body.displayHeight * 0.88);
      enemyBody.setSize(w, h, true);
    }
    this.physics.add.collider(this.player.body, enemy.body, () => {
      this.onEnemyBump(enemy);
    });
  }

  /**
   * Contact damage + ice rebound on every collider hit.
   * Arcade already separates bodies before this runs — do not require overlap
   * (that was skipping the shove, especially on top/bottom).
   */
  private onEnemyBump(enemy: Enemy): void {
    if (this.ended || this.upgrading || !enemy.body.active) {
      return;
    }

    this.onEnemyContact(enemy);

    const now = this.time.now;
    if ((this.enemyReboundUntil.get(enemy) ?? 0) > now) {
      enemy.syncHealthBar();
      return;
    }

    const physicsBody = enemy.body.body as Phaser.Physics.Arcade.Body | null;
    const pw = PLAYER.size * 0.5;
    const ph = PLAYER.size * 0.5;
    const ew = enemy.body.displayWidth * 0.5;
    const eh = enemy.body.displayHeight * 0.5;
    const dx = enemy.x - this.player.x;
    const dy = enemy.y - this.player.y;

    // Face of impact = dominant normalized axis (works after arcade separation).
    let nx = 0;
    let ny = 0;
    if (Math.abs(dx) / (pw + ew) > Math.abs(dy) / (ph + eh)) {
      nx = dx < 0 ? -1 : 1;
      enemy.body.setPosition(this.player.x + nx * (pw + ew), enemy.y);
    } else {
      ny = dy < 0 ? -1 : 1;
      enemy.body.setPosition(enemy.x, this.player.y + ny * (ph + eh));
    }

    if (physicsBody) {
      physicsBody.reset(enemy.body.x, enemy.body.y);
      const slide = Math.max(180, enemy.speed * 0.95);
      physicsBody.setVelocity(nx * slide, ny * slide);
      physicsBody.setDrag(70, 70);
    }
    this.enemyReboundUntil.set(enemy, now + 220);
    enemy.syncHealthBar();
  }

  private applyDroneContact(now: number): void {
    if (!this.drone || this.ended || this.upgrading) {
      return;
    }
    const origin = this.drone.worldPosition();
    const reach = this.drone.hitRadius;
    for (const entry of [...this.spawn.getLiveEnemies()]) {
      if (this.upgrading) {
        return;
      }
      const enemy = entry.entity;
      if (!enemy.body.active) {
        continue;
      }
      const dist = Phaser.Math.Distance.Between(origin.x, origin.y, enemy.x, enemy.y);
      if (dist > reach + enemy.body.displayWidth / 2) {
        continue;
      }
      const last = this.droneHitAt.get(enemy) ?? Number.NEGATIVE_INFINITY;
      if (now - last < UPGRADES.junie.contactCooldownMs) {
        continue;
      }
      this.droneHitAt.set(enemy, now);
      this.hurtEnemy(enemy, UPGRADES.junie.damage);
    }
  }

  private hurtEnemy(enemy: Enemy, amount: number): void {
    if (this.ended || this.upgrading || !enemy.body.active) {
      return;
    }
    let dmg = amount;
    if (this.run.powers.qodanaWeaken) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (d <= UPGRADES.qodanaRadius) {
        // weakened enemies take more from us
        dmg *= 1 + 0.15 * this.run.powers.weakenStacks;
      }
    }
    if (this.markedEnemy === enemy) {
      dmg *= UPGRADES.youtrackBonusDamage * (1 + 0.1 * (this.run.powers.markStacks - 1));
    }
    enemy.hp -= dmg;
    enemy.syncHealthBar();
    if (enemy.hp > 0) {
      return;
    }
    this.killEnemy(enemy);
  }

  private killColorFor(enemy: Enemy): number {
    switch (enemy.kind) {
      case 'techDebt':
        return NEON_HEX.violet;
      case 'criticalBug':
        return NEON_HEX.hot;
      case 'memoryLeak':
        return NEON_HEX.violet;
      case 'productionError':
        return NEON_HEX.orange;
      case 'clientRequest':
        return NEON_HEX.cyan;
      case 'scopeCreep':
        return NEON_HEX.yellow;
      default:
        return NEON_HEX.hot;
    }
  }

  private killEnemy(enemy: Enemy): void {
    const x = enemy.x;
    const y = enemy.y;
    const wasCreep = enemy instanceof ScopeCreep;
    const splits = wasCreep ? enemy.splitCount : 0;
    if (this.markedEnemy === enemy) {
      this.markedEnemy = null;
    }
    this.killFx?.burst(x, y, this.killColorFor(enemy));
    enemy.destroy();
    this.spawn.removeEntity(enemy);
    this.afterEnemyRemoved(x, y, wasCreep, splits);
  }

  /** Shared after an enemy body is gone (hurt path or bullet path). */
  private finishKill(enemy: Enemy, x: number, y: number): void {
    const wasCreep = enemy instanceof ScopeCreep;
    const splits = wasCreep ? enemy.splitCount : 0;
    if (this.markedEnemy === enemy) {
      this.markedEnemy = null;
    }
    this.killFx?.burst(x, y, this.killColorFor(enemy));
    this.spawn.removeEntity(enemy);
    this.afterEnemyRemoved(x, y, wasCreep, splits);
  }

  private afterEnemyRemoved(
    x: number,
    y: number,
    wasCreep: boolean,
    splits: number,
  ): void {
    if (wasCreep) {
      for (let i = 0; i < splits; i += 1) {
        const bug = this.spawn.spawnBugAt(x + (i - 0.5) * 18, y + (i - 0.5) * 12);
        this.wiredEnemies.add(bug);
        this.wireEnemyPlayerCollision(bug);
      }
    }

    const kill = registerKill(this.run);
    this.run = kill.state;
    if (kill.leveledUp) {
      this.pendingLevelUps += 1;
    } else if (!this.upgrading) {
      this.run.phase = 'playing';
    }
  }

  private applyPlayerDamage(raw: number): void {
    let dmg = raw * this.run.powers.damageTakenMul;
    if (this.run.powers.qodanaWeaken) {
      // nearby weaken also softens contact if enemies are close — already in damageTaken
    }
    if (this.run.player.shield > 0) {
      const absorb = Math.min(this.run.player.shield, dmg);
      this.run.player.shield -= absorb;
      dmg -= absorb;
    }
    if (dmg <= 0) {
      return;
    }
    const result = applyContactHit(this.player.hp, dmg);
    this.player.hp = result.hp;
    this.damageFlash?.pulse();
  }

  private onEnemyContact(enemy: Enemy): void {
    if (this.ended || this.upgrading || !enemy.body.active) {
      return;
    }
    if (!this.contactCd.tryHit(this.time.now, 500)) {
      return;
    }
    let dmg = enemy.damage;
    if (this.run.powers.qodanaWeaken) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      if (d <= UPGRADES.qodanaRadius) {
        dmg *= UPGRADES.qodanaWeakenMul;
      }
    }
    this.applyPlayerDamage(dmg);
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

        if (this.run.powers.poison) {
          const stacks = Math.max(1, this.run.powers.poisonStacks);
          this.poison.set(enemy, {
            until: this.time.now + UPGRADES.pycharmPoisonMs * (1 + 0.2 * (stacks - 1)),
            dps: UPGRADES.pycharmPoisonDps * stacks,
          });
        }

        if (this.run.powers.chain) {
          this.applyChain(enemy, bullet.damage);
        }

        if (this.run.powers.explodeOnHit) {
          const stacks = Math.max(1, this.run.powers.explodeStacks);
          this.pulseExplosion(
            enemy.x,
            enemy.y,
            UPGRADES.rubymineExplosionRadius * (1 + 0.1 * (stacks - 1)),
            UPGRADES.rubymineExplosionDamage * stacks,
            NEON_HEX.hot,
          );
        }

        // Splash (RubyMine) may already have killed the primary via hurtEnemy —
        // do not applyBulletHit/finishKill again (that double-counted XP/kills).
        if (!enemy.body.active) {
          if (bullet.pierceLeft > 0) {
            bullet.pierceLeft -= 1;
          } else {
            this.combat.forgetBullet(bullet);
            if (bullet.body.active) {
              bullet.destroy();
            }
          }
          return;
        }

        if (this.markedEnemy === enemy) {
          const markMul =
            UPGRADES.youtrackBonusDamage *
            (1 + 0.1 * (Math.max(1, this.run.powers.markStacks) - 1));
          // Primary hit is bullet.damage; add the mark surplus so total ≈ damage * markMul.
          enemy.hp -= bullet.damage * (markMul - 1);
        }

        const hit = applyBulletHit(bullet, enemy);
        if (hit.bulletGone) {
          this.combat.forgetBullet(bullet);
        }
        if (hit.killed) {
          // Body already destroyed by applyBulletHit — finish bookkeeping + FX.
          this.finishKill(enemy, enemy.x, enemy.y);
        } else {
          enemy.syncHealthBar();
        }
      });
    }
  }

  private applyChain(from: Enemy, damage: number): void {
    const radius = UPGRADES.ideaChainRadius;
    let best: Enemy | null = null;
    let bestScore = this.run.powers.smartTarget ? -1 : Number.POSITIVE_INFINITY;
    for (const entry of this.spawn.getLiveEnemies()) {
      if (entry.entity === from || !entry.entity.body.active) {
        continue;
      }
      const d = Phaser.Math.Distance.Between(from.x, from.y, entry.entity.x, entry.entity.y);
      if (d > radius) {
        continue;
      }
      if (this.run.powers.smartTarget) {
        const score = entry.entity.hp + entry.entity.damage * 2;
        if (score > bestScore) {
          bestScore = score;
          best = entry.entity;
        }
      } else if (d < bestScore) {
        bestScore = d;
        best = entry.entity;
      }
    }
    if (best) {
      this.hurtEnemy(best, damage * UPGRADES.ideaChainDamageFactor);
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
    this.arena?.destroy();
    this.arena = undefined;
    this.killFx?.destroy();
    this.killFx = undefined;
    this.damageFlash?.destroy();
    this.damageFlash = undefined;
    this.drone?.destroy();
    this.drone = null;
    for (const a of this.agents) {
      a.destroy();
    }
    this.agents = [];
    this.combat?.destroy();
    this.spawn?.destroy();
    this.hud?.destroy();
    this.inputSystem?.destroy();
    this.controlsHint?.destroy();
    this.controlsHint = undefined;
    this.fullscreen?.destroy();
    this.fullscreen = undefined;
    this.menuBtn?.remove();
    this.menuBtn = undefined;
  }
}
