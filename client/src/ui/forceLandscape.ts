/**
 * forceLandscape — entire flow (Menu / Game / Upgrade / GameOver) stays landscape.
 * Portrait: CSS-rotate host + logical vh×vw size; remap Phaser pointers.
 */
import type Phaser from 'phaser';
import { getGameHost } from './domHost';

const CLASS = 'force-landscape';

let lastPageX = 0;
let lastPageY = 0;
let patched = false;
let installed = false;

export function isPortraitViewport(): boolean {
  return window.innerHeight > window.innerWidth;
}

/** Landscape play size for the current viewport (swaps when portrait). */
export function landscapeSize(): { width: number; height: number } {
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  if (h > w) {
    return { width: h, height: w };
  }
  return { width: w, height: h };
}

/** Apply CSS class before Phaser boots so Menu opens already landscape. */
export function applyHostLandscapeClass(): void {
  const host = document.getElementById('game-container');
  if (!host) {
    return;
  }
  host.classList.toggle(CLASS, isPortraitViewport());
}

/** Try native lock (Android after gesture / fullscreen). */
export async function requestLandscapeLock(): Promise<void> {
  try {
    const orient = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (typeof orient?.lock === 'function') {
      await orient.lock('landscape');
    }
  } catch {
    // iOS / denied — CSS force-landscape remains.
  }
}

/**
 * Map viewport client coords → game-local coords while force-landscape CSS is on.
 * Inverse of: centered container, rotate(90deg) CW, size 100dvh × 100dvw.
 */
export function mapViewportToGame(clientX: number, clientY: number): { x: number; y: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const gameW = vh;
  const gameH = vw;
  const dx = clientX - vw / 2;
  const dy = clientY - vh / 2;
  return {
    x: -dy + gameW / 2,
    y: dx + gameH / 2,
  };
}

function patchScaleTransforms(game: Phaser.Game): void {
  if (patched) {
    return;
  }
  patched = true;
  const scale = game.scale;
  const origX = scale.transformX.bind(scale);
  const origY = scale.transformY.bind(scale);

  // Phaser calls transformX then transformY for the same event; keep a paired sample.
  scale.transformX = (pageX: number) => {
    lastPageX = pageX;
    if (!getGameHost().classList.contains(CLASS)) {
      return origX(pageX);
    }
    return mapViewportToGame(pageX, lastPageY).x;
  };

  scale.transformY = (pageY: number) => {
    lastPageY = pageY;
    if (!getGameHost().classList.contains(CLASS)) {
      return origY(pageY);
    }
    return mapViewportToGame(lastPageX, pageY).y;
  };
}

export function syncForceLandscape(game: Phaser.Game): void {
  applyHostLandscapeClass();

  const { width, height } = landscapeSize();
  if (game.scale.width !== width || game.scale.height !== height) {
    game.scale.resize(width, height);
  }

  const canvas = game.canvas;
  if (canvas) {
    canvas.style.width = '100%';
    canvas.style.height = '100%';
  }

  // Keep active scene cameras matched to landscape size.
  for (const scene of game.scene.getScenes(true)) {
    scene.cameras?.main?.setSize(width, height);
  }
}

/**
 * Call from every scene create so Menu / GameOver / Upgrade re-assert landscape
 * even if the player rotated mid-flow.
 */
export function ensureLandscape(game: Phaser.Game): void {
  syncForceLandscape(game);
  void requestLandscapeLock();
}

/** Install resize/orientation listeners + pointer remap. Call once after createGame. */
export function installForceLandscape(game: Phaser.Game): void {
  if (installed) {
    syncForceLandscape(game);
    return;
  }
  installed = true;
  patchScaleTransforms(game);
  const sync = () => syncForceLandscape(game);
  sync();
  window.addEventListener('resize', sync);
  window.addEventListener('orientationchange', () => {
    window.setTimeout(sync, 60);
  });
  const once = () => {
    void requestLandscapeLock();
    window.removeEventListener('pointerdown', once, true);
  };
  window.addEventListener('pointerdown', once, true);
}
