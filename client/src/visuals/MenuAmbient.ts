/**
 * MenuAmbient — decorative player drifting + firing into empty space behind Menu chrome.
 * Lightweight (no physics); uses the same cyan cube + bullet loop as the run.
 */
import Phaser from 'phaser';
import { PLAYER } from '../config/constants';
import { NEON_HEX } from '../config/theme';
import { BULLET, BULLET_ANIM, bulletFrameKey } from '../entities/Bullet';

interface Shot {
  sprite: Phaser.GameObjects.Sprite;
  vx: number;
  vy: number;
  life: number;
}

interface Spark {
  g: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  life: number;
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
}

export class MenuAmbient {
  private readonly scene: Phaser.Scene;
  private readonly layer: Phaser.GameObjects.Container;
  private readonly moteGfx: Phaser.GameObjects.Graphics;
  private readonly player: Phaser.GameObjects.Container;
  private readonly hull: Phaser.GameObjects.Rectangle;
  private readonly nose: Phaser.GameObjects.Rectangle;
  private readonly muzzle: Phaser.GameObjects.Rectangle;
  private readonly shots: Shot[] = [];
  private readonly sparks: Spark[] = [];
  private readonly motes: Mote[] = [];
  private w = 0;
  private h = 0;
  private t = 0;
  private fireAcc = 0;
  private aim = 0;
  private baseX = 0;
  private baseY = 0;
  private destroyed = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.moteGfx = scene.add.graphics();
    this.hull = scene.add.rectangle(0, 0, PLAYER.size, PLAYER.size, PLAYER.color, 0.72);
    this.hull.setStrokeStyle(2, 0xe8f7ff, 0.75);
    this.nose = scene.add.rectangle(PLAYER.size * 0.55, 0, 16, 6, NEON_HEX.magenta, 0.9);
    this.nose.setStrokeStyle(1, 0xe8f7ff, 0.8);
    this.muzzle = scene.add.rectangle(PLAYER.size * 0.85, 0, 10, 10, NEON_HEX.cyan, 0);
    this.player = scene.add.container(0, 0, [this.hull, this.nose, this.muzzle]);
    this.player.setAlpha(0.88);

    this.layer = scene.add.container(0, 0, [this.moteGfx, this.player]);
    this.layer.setDepth(-5).setScrollFactor(0);

    for (let i = 0; i < 18; i += 1) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.02,
        vy: (Math.random() - 0.5) * 0.02,
        size: 1.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  /** Place the demo pilot and seed mote field for the current viewport. */
  layout(width: number, height: number): void {
    if (this.destroyed || width < 2 || height < 2) {
      return;
    }
    this.w = width;
    this.h = height;
    this.baseX = width * 0.22;
    this.baseY = height * 0.58;
    this.player.setPosition(this.baseX, this.baseY);
    this.clearShots();
    this.clearSparks();
  }

  update(_time: number, delta: number): void {
    if (this.destroyed || this.w < 2) {
      return;
    }
    const dt = Math.min(delta, 50) / 1000;
    this.t += dt;

    // Soft bob + slow aim sweep toward open space on the right.
    const bobX = Math.sin(this.t * 0.7) * 10;
    const bobY = Math.cos(this.t * 0.95) * 14;
    this.aim = Math.sin(this.t * 0.55) * 0.42 + Math.sin(this.t * 0.17) * 0.12;
    const fx = Math.cos(this.aim);
    const fy = Math.sin(this.aim);
    this.player.setPosition(this.baseX + bobX, this.baseY + bobY);
    this.nose.setPosition(fx * PLAYER.size * 0.55, fy * PLAYER.size * 0.55);
    this.nose.setRotation(this.aim);
    this.muzzle.setPosition(fx * PLAYER.size * 0.9, fy * PLAYER.size * 0.9);

    this.fireAcc += delta;
    const fireEvery = 260;
    while (this.fireAcc >= fireEvery) {
      this.fireAcc -= fireEvery;
      this.spawnShot();
    }

    this.muzzle.setAlpha(Math.max(0, this.muzzle.alpha - dt * 4));

    for (let i = this.shots.length - 1; i >= 0; i -= 1) {
      const shot = this.shots[i]!;
      shot.life -= dt;
      shot.sprite.x += shot.vx * dt;
      shot.sprite.y += shot.vy * dt;
      const fade = Phaser.Math.Clamp(shot.life / 0.35, 0, 1);
      shot.sprite.setAlpha(0.55 * fade);
      const out =
        shot.life <= 0 ||
        shot.sprite.x < -40 ||
        shot.sprite.y < -40 ||
        shot.sprite.x > this.w + 40 ||
        shot.sprite.y > this.h + 40;
      if (out) {
        shot.sprite.destroy();
        this.shots.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i]!;
      s.life -= dt;
      s.g.x += s.vx * dt;
      s.g.y += s.vy * dt;
      s.g.setAlpha(Math.max(0, s.life) * 0.9);
      if (s.life <= 0) {
        s.g.destroy();
        this.sparks.splice(i, 1);
      }
    }

    this.drawMotes(dt);
  }

  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    this.clearShots();
    this.clearSparks();
    this.layer.destroy(true);
  }

  private spawnShot(): void {
    if (!this.scene.textures.exists(bulletFrameKey(1))) {
      return;
    }
    const spread = (Math.random() - 0.5) * 0.1;
    const ang = this.aim + spread;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const speed = 420 + Math.random() * 80;
    const ox = this.player.x + cos * (PLAYER.size * 0.75);
    const oy = this.player.y + sin * (PLAYER.size * 0.75);

    const sprite = this.scene.add.sprite(ox, oy, bulletFrameKey(1));
    sprite.setScale(BULLET.display / 16);
    sprite.setAlpha(0.55);
    sprite.setRotation(ang);
    if (this.scene.anims.exists(BULLET_ANIM)) {
      sprite.play(BULLET_ANIM);
    }
    this.layer.add(sprite);
    this.shots.push({ sprite, vx: cos * speed, vy: sin * speed, life: 1.6 });

    this.muzzle.setFillStyle(NEON_HEX.cyan, 0.85);
    this.muzzle.setAlpha(0.9);

    for (let i = 0; i < 3; i += 1) {
      const a = ang + (Math.random() - 0.5) * 0.8;
      const sp = 80 + Math.random() * 140;
      const g = this.scene.add.rectangle(ox, oy, 3, 3, NEON_HEX.cyan, 0.9);
      this.layer.add(g);
      this.sparks.push({
        g,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.18 + Math.random() * 0.15,
      });
    }
  }

  private drawMotes(dt: number): void {
    this.moteGfx.clear();
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < 0 || m.x > 1) {
        m.vx *= -1;
        m.x = Phaser.Math.Clamp(m.x, 0, 1);
      }
      if (m.y < 0 || m.y > 1) {
        m.vy *= -1;
        m.y = Phaser.Math.Clamp(m.y, 0, 1);
      }
      const pulse = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(this.t * 1.4 + m.phase));
      this.moteGfx.fillStyle(NEON_HEX.cyan, pulse);
      this.moteGfx.fillRect(m.x * this.w, m.y * this.h, m.size, m.size);
    }
  }

  private clearShots(): void {
    for (const shot of this.shots) {
      shot.sprite.destroy();
    }
    this.shots.length = 0;
  }

  private clearSparks(): void {
    for (const s of this.sparks) {
      s.g.destroy();
    }
    this.sparks.length = 0;
  }
}
