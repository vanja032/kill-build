/**
 * domHost — mount DOM overlays inside the Phaser fullscreen target.
 * Overlays on document.body disappear when only #game-container goes fullscreen.
 */
export const GAME_HOST_ID = 'game-container';

export function getGameHost(): HTMLElement {
  const host = document.getElementById(GAME_HOST_ID);
  if (!host) {
    throw new Error(`#${GAME_HOST_ID} missing`);
  }
  return host;
}
