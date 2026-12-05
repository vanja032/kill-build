/**
 * forceLandscape — entire flow stays landscape.
 * Portrait: CSS-rotate host + logical size; remap Phaser pointers.
 * Soft keyboard / fullscreen must not leave a right-edge gap.
 */
import type Phaser from 'phaser';
import { getGameHost } from './domHost';

const CLASS = 'force-landscape';

let lastPageX = 0;
let lastPageY = 0;
let patched = false;
let installed = false;
let gameRef: Phaser.Game | null = null;
/** Full-screen landscape size locked until orientation / fullscreen really changes. */
let lockedSize = { width: 0, height: 0 };
let lockedOrientKey = '';
/** Extra freeze while nickname keyboard is open. */
let layoutFrozen = false;
let unlockTimer: number | undefined;

function getFullscreenElement(): Element | null {
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function isHostFullscreen(): boolean {
  const host = document.getElementById('game-container');
  const fs = getFullscreenElement();
  return Boolean(host && fs && (fs === host || host.contains(fs)));
}

export function isPortraitViewport(): boolean {
  const { w, h } = viewportBox();
  return h > w;
}

function orientKey(): string {
  const type = screen.orientation?.type;
  if (type) {
    return type.startsWith('portrait') ? 'portrait' : 'landscape';
  }
  return isPortraitViewport() ? 'portrait' : 'landscape';
}

/** Physical viewport box (uses live fullscreen size when active). */
function viewportBox(): { w: number; h: number } {
  if (isHostFullscreen()) {
    const host = document.getElementById('game-container');
    // Prefer the fullscreen element's box after layout; fall back to window/screen.
    const cw = host?.clientWidth ?? 0;
    const ch = host?.clientHeight ?? 0;
    if (cw > 2 && ch > 2 && !host?.classList.contains(CLASS)) {
      // Unrotated fullscreen host already matches the screen.
      return { w: cw, h: ch };
    }
    const w = window.innerWidth || screen.width || 1;
    const h = window.innerHeight || screen.height || 1;
    return { w, h };
  }
  return { w: window.innerWidth || 1, h: window.innerHeight || 1 };
}

/** True when the soft keyboard has shrunk the visual viewport. */
export function isSoftKeyboardOpen(): boolean {
  const vv = window.visualViewport;
  if (!vv || vv.height <= 0) {
    return false;
  }
  const layoutH = Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0);
  if (layoutH <= 0) {
    return false;
  }
  return vv.height < layoutH * 0.85;
}

function rawLandscapeSize(): { width: number; height: number } {
  const { w, h } = viewportBox();
  if (h > w) {
    return { width: h, height: w };
  }
  return { width: w, height: h };
}

/** Drop cached size so the next sync remasures (fullscreen / orientation). */
export function invalidateLandscapeLock(): void {
  lockedOrientKey = '';
  lockedSize = { width: 0, height: 0 };
}

/**
 * Landscape play size. Ignores keyboard-driven shrink so the rotated host
 * does not get a smaller width (gap on the right).
 */
export function landscapeSize(): { width: number; height: number } {
  const key = orientKey();
  const raw = rawLandscapeSize();

  if (lockedSize.width > 0 && key === lockedOrientKey) {
    const shrunk =
      raw.width < lockedSize.width * 0.92 || raw.height < lockedSize.height * 0.92;
    if (shrunk || isSoftKeyboardOpen() || layoutFrozen) {
      return { ...lockedSize };
    }
  }

  lockedSize = raw;
  lockedOrientKey = key;
  return { ...lockedSize };
}

/** Freeze host/Phaser size while the soft keyboard / nickname editor is up. */
export function freezeLandscapeLayout(): void {
  layoutFrozen = true;
  if (unlockTimer !== undefined) {
    window.clearTimeout(unlockTimer);
    unlockTimer = undefined;
  }
  if (gameRef) {
    syncForceLandscape(gameRef);
  }
}

/** Release freeze after the keyboard finishes closing. */
export function unfreezeLandscapeLayout(delayMs = 320): void {
  if (unlockTimer !== undefined) {
    window.clearTimeout(unlockTimer);
  }
  unlockTimer = window.setTimeout(() => {
    unlockTimer = undefined;
    layoutFrozen = false;
    if (gameRef) {
      syncForceLandscape(gameRef);
    }
  }, delayMs);
}

/** Apply CSS class before Phaser boots so Menu opens already landscape. */
export function applyHostLandscapeClass(): void {
  const host = document.getElementById('game-container');
  if (!host) {
    return;
  }
  // Rotate whenever the live viewport is portrait (windowed or fullscreen).
  const portrait =
    isPortraitViewport() || (layoutFrozen && lockedOrientKey === 'portrait');
  host.classList.toggle(CLASS, portrait);
}

/**
 * Pin #game-container so keyboard/fullscreen cannot leave a right-side gap.
 */
function pinHostBox(width: number, height: number): void {
  const host = document.getElementById('game-container');
  if (!host || width < 2 || height < 2) {
    return;
  }

  const fs = isHostFullscreen();
  const portrait = isPortraitViewport() || lockedOrientKey === 'portrait';

  if (fs && !portrait) {
    // Landscape fullscreen: fill the FS viewport exactly (no leftover strip).
    host.classList.remove(CLASS);
    host.style.inset = '0';
    host.style.top = '0';
    host.style.left = '0';
    host.style.right = '0';
    host.style.bottom = '0';
    host.style.width = '100%';
    host.style.height = '100%';
    host.style.maxWidth = 'none';
    host.style.maxHeight = 'none';
    host.style.transform = 'none';
    host.style.transformOrigin = 'center center';
    return;
  }

  if (portrait || host.classList.contains(CLASS)) {
    host.classList.add(CLASS);
    // Rotated landscape surface centered in the (fullscreen or window) viewport.
    host.style.inset = 'auto';
    host.style.right = 'auto';
    host.style.bottom = 'auto';
    host.style.top = '50%';
    host.style.left = '50%';
    host.style.width = `${width}px`;
    host.style.height = `${height}px`;
    host.style.maxWidth = 'none';
    host.style.maxHeight = 'none';
    host.style.transform = 'translate(-50%, -50%) rotate(90deg)';
    host.style.transformOrigin = 'center center';
    return;
  }

  // Windowed landscape.
  host.style.inset = '0';
  host.style.top = '0';
  host.style.left = '0';
  host.style.right = '0';
  host.style.bottom = '0';
  host.style.width = `${width}px`;
  host.style.height = `${height}px`;
  host.style.transform = 'none';
  host.style.transformOrigin = '';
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
 */
export function mapViewportToGame(clientX: number, clientY: number): { x: number; y: number } {
  const size = landscapeSize();
  const { w: vw, h: vh } = viewportBox();
  const gameW = size.width;
  const gameH = size.height;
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
  gameRef = game;

  if (isSoftKeyboardOpen() || layoutFrozen) {
    if (lockedSize.width > 0) {
      pinHostBox(lockedSize.width, lockedSize.height);
    }
    return;
  }

  applyHostLandscapeClass();
  const { width, height } = landscapeSize();
  pinHostBox(width, height);

  if (game.scale.width !== width || game.scale.height !== height) {
    game.scale.resize(width, height);
  }

  const canvas = game.canvas;
  if (canvas) {
    canvas.style.width = '100%';
    canvas.style.height = '100%';
  }

  for (const scene of game.scene.getScenes(true)) {
    scene.cameras?.main?.setSize(width, height);
  }
}

export function ensureLandscape(game: Phaser.Game): void {
  syncForceLandscape(game);
  void requestLandscapeLock();
}

/** Fullscreen entered/exited — remasure so we don't keep a too-small locked box. */
export function onFullscreenLayoutChange(game: Phaser.Game = gameRef!): void {
  if (!game) {
    return;
  }
  invalidateLandscapeLock();
  layoutFrozen = false;
  const run = () => syncForceLandscape(game);
  run();
  window.setTimeout(run, 50);
  window.setTimeout(run, 200);
  window.setTimeout(run, 400);
}

/** Install resize/orientation listeners + pointer remap. Call once after createGame. */
export function installForceLandscape(game: Phaser.Game): void {
  gameRef = game;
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
    invalidateLandscapeLock();
    window.setTimeout(sync, 60);
    window.setTimeout(sync, 300);
  });
  window.visualViewport?.addEventListener('resize', () => {
    if (isSoftKeyboardOpen() || layoutFrozen) {
      if (lockedSize.width > 0) {
        pinHostBox(lockedSize.width, lockedSize.height);
      }
      return;
    }
    sync();
  });
  document.addEventListener('fullscreenchange', () => onFullscreenLayoutChange(game));
  document.addEventListener('webkitfullscreenchange', () => onFullscreenLayoutChange(game));
  const once = () => {
    void requestLandscapeLock();
    window.removeEventListener('pointerdown', once, true);
  };
  window.addEventListener('pointerdown', once, true);
}
