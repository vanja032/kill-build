/**
 * Phaser.Game factory — Arcade physics, landscape FIT scale, top-down (no gravity).
 */
import Phaser from 'phaser';
import { GAME } from '../config/constants';
import { MenuScene } from '../scenes/MenuScene';
import { GameScene } from '../scenes/GameScene';
import { UpgradeScene } from '../scenes/UpgradeScene';
import { GameOverScene } from '../scenes/GameOverScene';

export function createGame(parent: string): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#0b0f14',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME.width,
      height: GAME.height,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [MenuScene, GameScene, UpgradeScene, GameOverScene],
  };

  const game = new Phaser.Game(config);
  // Dev/test hook for Playwright and booth debugging.
  (globalThis as unknown as { __killBuildGame?: Phaser.Game }).__killBuildGame = game;
  return game;
}
