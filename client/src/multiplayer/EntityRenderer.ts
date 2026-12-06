/**
 * Stable entityId → Phaser sprite map with simple pooling (no recreate per snapshot).
 * Projectiles use Solo bullet sprites (pooled); overflow falls back to Graphics dots.
 */
import Phaser from 'phaser';
import { defForCode, MP_COMBAT } from '@kill-build/shared';
import { UPGRADES } from '../config/constants';
import { BULLET, BULLET_ANIM, bulletFrameKey } from '../entities/Bullet';
import { EnemyHealthBar } from '../ui/EnemyHealthBar';
import type { InterpEnemy, InterpPlayer, InterpProjectile } from './InterpolationSystem';

const PLAYER_COLORS = [0x00f0ff, 0x39ff14, 0xff2bd6, 0xffe66d, 0xff6b35];
/** Soft cap for sprite projectiles; extras drawn as cheap dots. */
const MAX_BULLET_SPRITES = 96;
const MAX_DRAWN_PROJECTILES = 160;
/** Cap damaged HP bars near camera — bars were 2 GameObjects × N enemies. */
const MAX_HP_BARS = 14;
const MARK_STROKE = 0xff2bd6;
const SHIELD_STROKE = 0xa5f3fc;
const OVERDRIVE_FILL = 0xff6b35;
const QODANA_RING = 0x8b5cf6;
const POISON_FILL = 0x39ff14;
/** Bit3 overdrive, Bit4 shield — matches SnapshotPlayer flags. */
const FLAG_OVERDRIVE = 8;
const FLAG_SHIELD = 16;

export class EntityRenderer {
  private players = new Map<number, Phaser.GameObjects.Container>();
  private junies = new Map<number, Phaser.GameObjects.Rectangle>();
  /** Client-driven orbit angle — avoids 30 Hz snapshot flicker. */
  private junieAngles = new Map<number, number>();
  private airAgents = new Map<string, Phaser.GameObjects.Rectangle>();
  private auras = new Map<number, Phaser.GameObjects.Arc>();
  private auraRadius = new Map<number, number>();
  private qodanaRings = new Map<number, Phaser.GameObjects.Arc>();
  private qodanaRadius = new Map<number, number>();
  private shieldRings = new Map<number, Phaser.GameObjects.Arc>();
  private enemies = new Map<number, Phaser.GameObjects.Rectangle>();
  private enemyBars = new Map<number, EnemyHealthBar>();
  private enemyPool: Phaser.GameObjects.Rectangle[] = [];
  private barPool: EnemyHealthBar[] = [];
  private enemyType = new Map<number, number>();
  private enemyRadius = new Map<number, number>();
  private readonly projectileGfx: Phaser.GameObjects.Graphics;
  private readonly bulletSprites = new Map<number, Phaser.GameObjects.Sprite>();
  private readonly bulletPool: Phaser.GameObjects.Sprite[] = [];
  private bulletsReady = false;
  private localPlayerId: number | null = null;
  private followStarted = false;
  private readonly seenPlayers = new Set<number>();
  private readonly seenEnemies = new Set<number>();
  private readonly seenAgents = new Set<string>();
  private readonly seenBullets = new Set<number>();
  private readonly markedIds = new Set<number>();
  private readonly poisonedIds = new Set<number>();
  private readonly showBarIds = new Set<number>();
  private readonly damagedScratch: Array<{
    id: number;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    size: number;
    d2: number;
    hurt: boolean;
  }> = [];
  private readonly enemyHurtUntil = new Map<number, number>();

  constructor(private readonly scene: Phaser.Scene) {
    this.projectileGfx = scene.add.graphics().setDepth(4);
    this.bulletsReady = scene.textures.exists(bulletFrameKey(1));
  }

  setLocalPlayerId(id: number): void {
    this.localPlayerId = id;
  }

  setMarkedEnemyIds(ids: number[] | undefined): void {
    this.markedIds.clear();
    if (!ids) {
      return;
    }
    for (const id of ids) {
      this.markedIds.add(id);
    }
  }

  setPoisonedEnemyIds(ids: number[] | undefined): void {
    this.poisonedIds.clear();
    if (!ids) {
      return;
    }
    for (const id of ids) {
      this.poisonedIds.add(id);
    }
  }

  sync(
    players: InterpPlayer[],
    enemies: InterpEnemy[],
    projectiles: InterpProjectile[],
    dtMs = 16.67,
  ): void {
    const dtSec = Math.max(0, dtMs) / 1000;
    this.seenPlayers.clear();
    for (const p of players) {
      this.seenPlayers.add(p.id);
      let go = this.players.get(p.id);
      if (!go) {
        const color = PLAYER_COLORS[p.id % PLAYER_COLORS.length]!;
        const hull = this.scene.add.rectangle(0, 0, 36, 36, color);
        hull.setStrokeStyle(2, 0xe8f7ff, 0.9);
        const nose = this.scene.add.rectangle(36 * 0.55, 0, 16, 6, 0xff2bd6);
        go = this.scene.add.container(p.x, p.y, [hull, nose]);
        go.setDepth(p.id === this.localPlayerId ? 6 : 5);
        this.players.set(p.id, go);
      }
      go.setPosition(p.x, p.y);
      go.setRotation(Math.atan2(p.aimY, p.aimX));
      const disconnected = (p.flags & 1) !== 0;
      const dead = (p.flags & 2) !== 0;
      const overdrive = !dead && (p.flags & FLAG_OVERDRIVE) !== 0;
      const hasShield = !dead && ((p.flags & FLAG_SHIELD) !== 0 || (p.shield ?? 0) > 0);
      go.setVisible(!dead);
      go.setAlpha(disconnected ? 0.35 : 1);
      const hull = go.list[0] as Phaser.GameObjects.Rectangle | undefined;
      if (hull) {
        const base = PLAYER_COLORS[p.id % PLAYER_COLORS.length]!;
        hull.setFillStyle(overdrive ? OVERDRIVE_FILL : base, 1);
        if (hasShield) {
          hull.setStrokeStyle(3, SHIELD_STROKE, 0.95);
        } else {
          hull.setStrokeStyle(2, 0xe8f7ff, 0.9);
        }
      }
      this.syncShieldRing(p.id, p.x, p.y, hasShield && !dead);
      this.syncQodanaRing(p.id, p.x, p.y, dead ? 0 : (p.qodanaRadius ?? 0));

      const hasJunie = !dead && (p.flags & 4) !== 0;
      if (hasJunie) {
        let angle = this.junieAngles.get(p.id);
        if (angle === undefined) {
          angle =
            typeof p.junieX === 'number' && typeof p.junieY === 'number'
              ? Math.atan2(p.junieY - p.y, p.junieX - p.x)
              : 0;
        }
        angle += MP_COMBAT.junieOrbitSpeed * dtSec;
        this.junieAngles.set(p.id, angle);
        const jx = p.x + Math.cos(angle) * MP_COMBAT.junieOrbitRadius;
        const jy = p.y + Math.sin(angle) * MP_COMBAT.junieOrbitRadius;

        let orb = this.junies.get(p.id);
        if (!orb) {
          const size = UPGRADES.junie.size;
          orb = this.scene.add.rectangle(jx, jy, size, size, UPGRADES.junie.color, 0.95);
          orb.setStrokeStyle(2, 0xffe6ff, 0.85);
          orb.setDepth(7);
          this.junies.set(p.id, orb);
        } else {
          orb.setVisible(true);
          orb.setPosition(jx, jy);
        }
      } else {
        const orb = this.junies.get(p.id);
        if (orb) {
          orb.setVisible(false);
        }
        this.junieAngles.delete(p.id);
      }

      const agentKeyPrefix = `${p.id}:`;
      this.seenAgents.clear();
      if (!dead && p.agents) {
        p.agents.forEach((a, i) => {
          const key = `${agentKeyPrefix}${i}`;
          this.seenAgents.add(key);
          let box = this.airAgents.get(key);
          if (!box) {
            const size = UPGRADES.air.size;
            box = this.scene.add.rectangle(a.x, a.y, size, size, UPGRADES.air.color, 0.9);
            box.setStrokeStyle(1, 0xccffcc, 0.9);
            box.setDepth(6);
            this.airAgents.set(key, box);
          } else {
            box.setVisible(true);
            box.x += (a.x - box.x) * 0.25;
            box.y += (a.y - box.y) * 0.25;
          }
        });
      }
      for (const [key, box] of this.airAgents) {
        if (key.startsWith(agentKeyPrefix) && !this.seenAgents.has(key)) {
          box.destroy();
          this.airAgents.delete(key);
        }
      }

      if (!dead && typeof p.auraRadius === 'number' && p.auraRadius > 0) {
        let ring = this.auras.get(p.id);
        const prevR = this.auraRadius.get(p.id);
        if (!ring) {
          ring = this.scene.add.circle(p.x, p.y, p.auraRadius, 0x00c1d5, 0.08);
          ring.setStrokeStyle(2, 0x00c1d5, 0.35);
          ring.setDepth(2);
          this.auras.set(p.id, ring);
          this.auraRadius.set(p.id, p.auraRadius);
        } else {
          ring.setVisible(true);
          ring.setPosition(p.x, p.y);
          if (prevR !== p.auraRadius) {
            ring.setRadius(p.auraRadius);
            this.auraRadius.set(p.id, p.auraRadius);
          }
        }
      } else {
        const ring = this.auras.get(p.id);
        if (ring) {
          ring.setVisible(false);
        }
      }

      if (p.id === this.localPlayerId && !dead) {
        if (!this.followStarted) {
          // Mild lerp — hard 1,1 turned every auth micro-correct into a full camera pop.
          this.scene.cameras.main.startFollow(go, true, 0.22, 0.22);
          this.scene.cameras.main.setRoundPixels(false);
          this.followStarted = true;
        }
      }
      // Keep camera follow through death → respawn (clearing it caused a jump).
    }
    for (const [id, go] of this.players) {
      if (!this.seenPlayers.has(id)) {
        // Never drop the local hull for a missing sample — respawn frames used to
        // destroy it and recreate at spawn (visible teleport + muzzle break).
        if (id === this.localPlayerId) {
          go.setVisible(false);
          continue;
        }
        go.destroy(true);
        this.players.delete(id);
        this.junies.get(id)?.destroy();
        this.junies.delete(id);
        this.junieAngles.delete(id);
        this.auras.get(id)?.destroy();
        this.auras.delete(id);
        this.auraRadius.delete(id);
        this.qodanaRings.get(id)?.destroy();
        this.qodanaRings.delete(id);
        this.qodanaRadius.delete(id);
        this.shieldRings.get(id)?.destroy();
        this.shieldRings.delete(id);
        for (const [key, box] of this.airAgents) {
          if (key.startsWith(`${id}:`)) {
            box.destroy();
            this.airAgents.delete(key);
          }
        }
      }
    }

    this.seenEnemies.clear();
    this.damagedScratch.length = 0;
    const cam = this.scene.cameras.main;
    const cx = cam.worldView.centerX;
    const cy = cam.worldView.centerY;
    for (const e of enemies) {
      this.seenEnemies.add(e.id);
      const def = defForCode(e.type);
      const radius = e.radius > 0 ? e.radius : def.radius;
      const size = radius * 2;
      let go = this.enemies.get(e.id);
      if (!go) {
        go = this.enemyPool.pop();
        if (!go) {
          // No stroke — fill-only cubes are much cheaper in crowded fights.
          go = this.scene.add.rectangle(0, 0, size, size, def.color);
        } else {
          go.setActive(true).setVisible(true);
          go.setFillStyle(def.color, 1);
          go.setSize(size, size);
          go.setDisplaySize(size, size);
        }
        go.setDepth(3);
        this.enemies.set(e.id, go);
        this.enemyType.set(e.id, e.type);
        this.enemyRadius.set(e.id, radius);
      } else {
        if (this.enemyType.get(e.id) !== e.type) {
          go.setFillStyle(def.color, 1);
          go.setStrokeStyle();
          this.enemyType.set(e.id, e.type);
        }
        if (this.enemyRadius.get(e.id) !== radius) {
          go.setSize(size, size);
          go.setDisplaySize(size, size);
          this.enemyRadius.set(e.id, radius);
          // Size changed — recycle bar next time it's needed.
          const oldBar = this.enemyBars.get(e.id);
          if (oldBar) {
            oldBar.setVisible(false);
            this.barPool.push(oldBar);
            this.enemyBars.delete(e.id);
          }
        }
      }
      go.setPosition(e.x, e.y);
      const marked = this.markedIds.has(e.id);
      const poisoned = this.poisonedIds.has(e.id);
      if (marked) {
        go.setStrokeStyle(3, MARK_STROKE, 0.95);
      } else if (poisoned) {
        go.setStrokeStyle(2, POISON_FILL, 0.85);
      } else {
        go.setStrokeStyle();
      }
      if (e.hurt) {
        this.enemyHurtUntil.set(e.id, performance.now() + 180);
        go.setFillStyle(0xffffff, 1);
      } else {
        const until = this.enemyHurtUntil.get(e.id);
        if (until && until > performance.now()) {
          go.setFillStyle(0xffffff, 1);
        } else {
          if (until) {
            this.enemyHurtUntil.delete(e.id);
          }
          if (poisoned) {
            go.setFillStyle(POISON_FILL, 0.85);
          } else {
            go.setFillStyle(def.color, 1);
          }
        }
      }
      const maxHp = Math.max(1, e.maxHp);
      if (e.hp < maxHp) {
        const dx = e.x - cx;
        const dy = e.y - cy;
        this.damagedScratch.push({
          id: e.id,
          x: e.x,
          y: e.y,
          hp: e.hp,
          maxHp,
          size,
          // Recently hurt enemies win the bar slots even if slightly farther.
          d2: e.hurt ? (dx * dx + dy * dy) * 0.15 : dx * dx + dy * dy,
          hurt: Boolean(e.hurt),
        });
      }
    }
    for (const [id, go] of this.enemies) {
      if (!this.seenEnemies.has(id)) {
        go.setActive(false).setVisible(false);
        this.enemyPool.push(go);
        this.enemies.delete(id);
        this.enemyType.delete(id);
        this.enemyRadius.delete(id);
        this.enemyHurtUntil.delete(id);
        const bar = this.enemyBars.get(id);
        if (bar) {
          bar.setVisible(false);
          this.barPool.push(bar);
          this.enemyBars.delete(id);
        }
      }
    }

    // Nearest damaged (+ recently hurt) keep HP bars.
    this.damagedScratch.sort((a, b) => a.d2 - b.d2);
    this.showBarIds.clear();
    const nBars = Math.min(MAX_HP_BARS, this.damagedScratch.length);
    for (let i = 0; i < nBars; i += 1) {
      const d = this.damagedScratch[i]!;
      this.showBarIds.add(d.id);
      let bar = this.enemyBars.get(d.id);
      if (!bar) {
        bar = this.takeBar(d.size);
        this.enemyBars.set(d.id, bar);
      } else if (!bar.fitsEnemySize(d.size)) {
        bar.destroy();
        bar = this.takeBar(d.size);
        this.enemyBars.set(d.id, bar);
      }
      bar.setVisible(true);
      bar.sync(d.x, d.y, d.hp, d.maxHp);
    }
    for (const [id, bar] of this.enemyBars) {
      if (!this.showBarIds.has(id)) {
        bar.setVisible(false);
        this.barPool.push(bar);
        this.enemyBars.delete(id);
      }
    }

    this.syncProjectiles(projectiles);
  }

  private syncProjectiles(projectiles: InterpProjectile[]): void {
    this.seenBullets.clear();
    const g = this.projectileGfx;
    g.clear();
    let spriteCount = 0;
    let drewDots = false;
    const n = Math.min(projectiles.length, MAX_DRAWN_PROJECTILES);
    for (let i = 0; i < n; i += 1) {
      const b = projectiles[i]!;
      this.seenBullets.add(b.id);
      if (this.bulletsReady && spriteCount < MAX_BULLET_SPRITES) {
        spriteCount += 1;
        let spr = this.bulletSprites.get(b.id);
        if (!spr) {
          spr = this.bulletPool.pop();
          if (!spr) {
            spr = this.scene.add.sprite(b.x, b.y, bulletFrameKey(1));
            spr.setScale(BULLET.display / 16);
            spr.setDepth(4);
            if (this.scene.anims.exists(BULLET_ANIM)) {
              spr.play(BULLET_ANIM);
            }
          } else {
            spr.setActive(true).setVisible(true);
            if (this.scene.anims.exists(BULLET_ANIM) && !spr.anims.isPlaying) {
              spr.play(BULLET_ANIM);
            }
          }
          this.bulletSprites.set(b.id, spr);
        }
        spr.setPosition(b.x, b.y);
        if (b.vx !== 0 || b.vy !== 0) {
          spr.setRotation(Math.atan2(b.vy, b.vx));
        }
        continue;
      }
      if (!drewDots) {
        g.fillStyle(0xffe66d, 0.95);
        drewDots = true;
      }
      g.fillRect(b.x - 3, b.y - 3, 6, 6);
    }
    for (const [id, spr] of this.bulletSprites) {
      if (!this.seenBullets.has(id)) {
        spr.setActive(false).setVisible(false);
        spr.anims.stop();
        this.bulletPool.push(spr);
        this.bulletSprites.delete(id);
      }
    }
  }

  getLocalContainer(): Phaser.GameObjects.Container | null {
    if (this.localPlayerId === null) {
      return null;
    }
    return this.players.get(this.localPlayerId) ?? null;
  }

  /** Lock the camera on the current view while the local player is dead. */
  freezeFollow(): void {
    const cam = this.scene.cameras.main;
    cam.stopFollow();
    this.followStarted = false;
  }

  /** Snap local hull and resume camera follow after respawn. */
  resumeFollowAt(x: number, y: number): void {
    const go = this.getLocalContainer();
    if (go) {
      go.setPosition(x, y);
      go.setVisible(true);
      this.scene.cameras.main.startFollow(go, true, 0.22, 0.22);
      this.scene.cameras.main.setRoundPixels(false);
      this.followStarted = true;
    } else {
      this.followStarted = false;
    }
  }

  private syncShieldRing(id: number, x: number, y: number, on: boolean): void {
    if (!on) {
      const ring = this.shieldRings.get(id);
      if (ring) {
        ring.setVisible(false);
      }
      return;
    }
    let ring = this.shieldRings.get(id);
    if (!ring) {
      ring = this.scene.add.circle(x, y, 28, SHIELD_STROKE, 0.06);
      ring.setStrokeStyle(2, SHIELD_STROKE, 0.55);
      ring.setDepth(4);
      this.shieldRings.set(id, ring);
    } else {
      ring.setVisible(true);
      ring.setPosition(x, y);
    }
  }

  private syncQodanaRing(id: number, x: number, y: number, radius: number): void {
    if (radius <= 0) {
      const ring = this.qodanaRings.get(id);
      if (ring) {
        ring.setVisible(false);
      }
      return;
    }
    let ring = this.qodanaRings.get(id);
    const prev = this.qodanaRadius.get(id);
    if (!ring) {
      ring = this.scene.add.circle(x, y, radius, QODANA_RING, 0.05);
      ring.setStrokeStyle(2, QODANA_RING, 0.4);
      ring.setDepth(2);
      this.qodanaRings.set(id, ring);
      this.qodanaRadius.set(id, radius);
    } else {
      ring.setVisible(true);
      ring.setPosition(x, y);
      if (prev !== radius) {
        ring.setRadius(radius);
        this.qodanaRadius.set(id, radius);
      }
    }
  }

  private takeBar(enemySize: number): EnemyHealthBar {
    while (this.barPool.length > 0) {
      const bar = this.barPool.pop()!;
      if (bar.fitsEnemySize(enemySize)) {
        return bar;
      }
      bar.destroy();
    }
    return new EnemyHealthBar(this.scene, enemySize);
  }

  destroy(): void {
    for (const go of this.players.values()) {
      go.destroy(true);
    }
    for (const orb of this.junies.values()) {
      orb.destroy();
    }
    for (const box of this.airAgents.values()) {
      box.destroy();
    }
    for (const ring of this.auras.values()) {
      ring.destroy();
    }
    for (const ring of this.qodanaRings.values()) {
      ring.destroy();
    }
    for (const ring of this.shieldRings.values()) {
      ring.destroy();
    }
    for (const go of this.enemies.values()) {
      go.destroy();
    }
    for (const bar of this.enemyBars.values()) {
      bar.destroy();
    }
    for (const bar of this.barPool) {
      bar.destroy();
    }
    for (const go of this.enemyPool) {
      go.destroy();
    }
    for (const spr of this.bulletSprites.values()) {
      spr.destroy();
    }
    for (const spr of this.bulletPool) {
      spr.destroy();
    }
    this.projectileGfx.destroy();
    this.players.clear();
    this.junies.clear();
    this.junieAngles.clear();
    this.airAgents.clear();
    this.auras.clear();
    this.auraRadius.clear();
    this.qodanaRings.clear();
    this.qodanaRadius.clear();
    this.shieldRings.clear();
    this.enemies.clear();
    this.enemyBars.clear();
    this.enemyPool = [];
    this.barPool = [];
    this.bulletSprites.clear();
    this.bulletPool.length = 0;
    this.enemyType.clear();
    this.enemyRadius.clear();
    this.enemyHurtUntil.clear();
    this.markedIds.clear();
    this.poisonedIds.clear();
    this.followStarted = false;
  }
}
