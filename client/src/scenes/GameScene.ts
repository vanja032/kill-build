/**
 * GameScene — arena loop MVP-1…4: move, auto-shoot, spawn, HUD, timer, win/lose.
 */
import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Bullet } from '../entities/Bullet';
import { Bug } from '../entities/Bug';
import { TechDebt } from '../entities/TechDebt';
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
import { Hud } from '../ui/Hud';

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
  private contactCd = new ContactCooldown();
  private ended = false;
  private wiredEnemies = new WeakSet<object>();

  constructor() {
    super('Game');
  }

  create(): void {
    const { width, height } = this.scale;
    this.ended = false;
    this.run = createInitialRunState();
    this.run.phase = 'playing';

    this.physics.world.setBounds(20, 20, width - 40, height - 40);
    this.add
      .rectangle(width / 2, height / 2, width - 40, height - 40, 0x15202b)
      .setStrokeStyle(2, 0x2f81f7);

    this.player = new Player(this, width / 2, height / 2);
    this.inputSystem = new InputSystem(this);
    this.combat = new CombatSystem(this, this.run.player.fireRateMs);
    this.spawn = new SpawnSystem(this);
    this.timer = new RunTimer(this.run.timeLeft);
    this.hud = new Hud(this);

    // Seed a few enemies so the booth never waits on the first interval.
    this.spawn.spawnBug();
    this.spawn.spawnBug();
    this.spawn.spawnTechDebt();
    this.wireNewEnemies();

    this.hud.update(this.hudModel());

    // Bottom-center between sticks (D-017).
    const back = this.add
      .text(width / 2, height - 28, 'MENU', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '18px',
        color: '#0b0f14',
        backgroundColor: '#9aa7b5',
        padding: { x: 14, y: 8 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(40)
      .setInteractive({ useHandCursor: true });

    back.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      this.shutdownSystems();
      this.scene.start('Menu');
    });
  }

  update(_time: number, delta: number): void {
    if (this.ended) {
      return;
    }

    const dir = this.inputSystem.getMoveVector();
    this.player.setVelocity(dir.x * this.player.moveSpeed, dir.y * this.player.moveSpeed);

    const aim = this.inputSystem.getAimVector();
    this.player.setFacing(aim.x, aim.y);
    this.player.syncNose();

    this.timer.update(delta);
    this.run.timeLeft = this.timer.timeLeft;

    this.spawn.update(delta);
    this.wireNewEnemies();
    this.spawn.chaseAll(this.player.x, this.player.y);

    const bullet = this.combat.update(delta, {
      x: this.player.x,
      y: this.player.y,
      damage: this.player.damage,
      facingX: this.player.facingX,
      facingY: this.player.facingY,
    });
    if (bullet) {
      this.wireBulletHits(bullet);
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
    if (this.ended || !enemy.body.active) {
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
        if (this.ended || !bullet.body.active || !enemy.body.active) {
          return;
        }
        const hit = applyBulletHit(bullet, enemy);
        if (hit.bulletGone) {
          this.combat.forgetBullet(bullet);
        }
        if (hit.killed) {
          this.spawn.removeEntity(enemy);
          const kill = registerKill(this.run);
          this.run = kill.state;
          this.run.phase = 'playing';
          // leveledUp reserved for MVP-5 UpgradeScene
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
    this.scene.start('GameOver', result);
  }

  private shutdownSystems(): void {
    this.combat.destroy();
    this.spawn.destroy();
    this.hud.destroy();
    this.inputSystem.destroy();
  }
}
