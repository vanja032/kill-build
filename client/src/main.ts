/**
 * Client boot — force landscape host class, fonts, then Phaser (whole flow horizontal).
 */
import { installAudioUnlock } from './audio/GameAudio';
import { createGame } from './game/createGame';
import './ui/overlay.css';
import { applyHostLandscapeClass, installForceLandscape } from './ui/forceLandscape';

async function boot(): Promise<void> {
  // Before Phaser: rotate host if portrait so Menu never paints tall.
  applyHostLandscapeClass();

  try {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.load('16px "Press Start 2P"'),
        document.fonts.load('16px "Share Tech Mono"'),
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 1500)),
      ]);
    }
  } catch {
    // Offline / blocked fonts — fall back to monospace stacks.
  }

  const game = createGame('game-container');
  installForceLandscape(game);
  installAudioUnlock(game);
}

void boot();
