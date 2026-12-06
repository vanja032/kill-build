/**
 * Phaser.Game factory — size controlled by forceLandscape / window (always landscape play surface).
 */
import Phaser from 'phaser';
import { MenuScene } from '../scenes/MenuScene';
import { GameScene } from '../scenes/GameScene';
import { UpgradeScene } from '../scenes/UpgradeScene';
import { GameOverScene } from '../scenes/GameOverScene';
import { MultiplayerGameScene } from '../multiplayer/MultiplayerGameScene';

function initialSize(): { width: number; height: number } {
  const w = window.innerWidth || 1280;
  const h = window.innerHeight || 720;
  // Start in landscape logical size even if the phone is currently portrait.
  if (h > w) {
    return { width: h, height: w };
  }
  return { width: w, height: h };
}

export function createGame(parent: string): Phaser.Game {
  const size = initialSize();
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#05060a',
    expandParent: true,
    input: {
      activePointers: 4,
    },
    scale: {
      // NONE + explicit resize: CSS rotate breaks getBoundingClientRect-based RESIZE.
      mode: Phaser.Scale.NONE,
      width: size.width,
      height: size.height,
      autoRound: false,
      fullscreenTarget: parent,
    },
    render: {
      antialias: true,
      roundPixels: false,
      powerPreference: 'high-performance',
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [MenuScene, GameScene, UpgradeScene, GameOverScene, MultiplayerGameScene],
  };

  const game = new Phaser.Game(config);
  (globalThis as unknown as { __killBuildGame?: Phaser.Game }).__killBuildGame = game;
  return game;
}
