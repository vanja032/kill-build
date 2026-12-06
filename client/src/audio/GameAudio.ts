/**
 * GameAudio — looping booth BGM + bullet SFX (shared across scenes).
 */
import type Phaser from 'phaser';
import { ASSETS } from '../config/assets';

export const AUDIO = {
  bgm: 'audio-bgm',
  bullet: 'audio-bullet',
} as const;

const BGM_VOLUME = 0.38;
const BULLET_VOLUME = 0.08;

let unlockArmed = false;

/** Queue BGM + bullet into the Phaser loader (safe to call from multiple scenes). */
export function preloadGameAudio(scene: Phaser.Scene): void {
  if (!scene.cache.audio.exists(AUDIO.bgm)) {
    scene.load.audio(AUDIO.bgm, ASSETS.audio.background);
  }
  if (!scene.cache.audio.exists(AUDIO.bullet)) {
    scene.load.audio(AUDIO.bullet, ASSETS.audio.bullet);
  }
}

/**
 * Browsers block autoplay until a gesture. First pointerdown unlocks WebAudio
 * and starts the looping background track.
 */
export function installAudioUnlock(game: Phaser.Game): void {
  if (unlockArmed) {
    return;
  }
  unlockArmed = true;
  const onGesture = () => {
    const active = game.scene.getScenes(true)[0];
    if (!active) {
      return;
    }
    active.sound.unlock();
    startBgm(active);
  };
  window.addEventListener('pointerdown', onGesture, true);
  window.addEventListener('keydown', onGesture, true);
}

/** Start (or resume) the looping background track. No-op if already playing. */
export function startBgm(scene: Phaser.Scene): void {
  if (!scene.cache.audio.exists(AUDIO.bgm)) {
    return;
  }
  const existing = scene.sound.get(AUDIO.bgm);
  if (existing) {
    if (!existing.isPlaying) {
      existing.play({ loop: true, volume: BGM_VOLUME });
    }
    return;
  }
  scene.sound.play(AUDIO.bgm, { loop: true, volume: BGM_VOLUME });
}

/** One-shot when a real bullet is spawned. */
export function playBullet(scene: Phaser.Scene): void {
  if (!scene.cache.audio.exists(AUDIO.bullet)) {
    return;
  }
  scene.sound.play(AUDIO.bullet, {
    volume: BULLET_VOLUME,
    // Slight pitch variance so rapid fire does not sound identical.
    detune: Math.floor((Math.random() - 0.5) * 180),
  });
}

let lastBulletAt = 0;

/** Rate-limited bullet chirp for co-op (burst/multidir would otherwise spam voices). */
export function playBulletThrottled(scene: Phaser.Scene, minGapMs = 50): void {
  const now = performance.now();
  if (now - lastBulletAt < minGapMs) {
    return;
  }
  lastBulletAt = now;
  playBullet(scene);
}
