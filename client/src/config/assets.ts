/**
 * Static asset slots under `client/public/assets`.
 * Vite serves them at `/assets/...`.
 * Upgrade icons are official JetBrains product SVGs.
 */
export const ASSETS = {
  sprites: {
    player: '/assets/sprites/player/player.png',
    weapon: '/assets/sprites/player/weapon.png',
    bug: '/assets/sprites/enemies/bug.png',
    techDebt: '/assets/sprites/enemies/tech-debt.png',
    junie: '/assets/sprites/companions/junie.png',
    bullet: '/assets/sprites/projectiles/bullet.png',
    /** 8-frame loop, 16×16, points right. */
    bulletFrames: [
      '/assets/sprites/projectiles/bullet/frame_01.png',
      '/assets/sprites/projectiles/bullet/frame_02.png',
      '/assets/sprites/projectiles/bullet/frame_03.png',
      '/assets/sprites/projectiles/bullet/frame_04.png',
      '/assets/sprites/projectiles/bullet/frame_05.png',
      '/assets/sprites/projectiles/bullet/frame_06.png',
      '/assets/sprites/projectiles/bullet/frame_07.png',
      '/assets/sprites/projectiles/bullet/frame_08.png',
    ],
    droneBullet: '/assets/sprites/projectiles/drone-bullet.png',
  },
  arena: {
    arena: '/assets/arena/arena.png',
    floor: '/assets/arena/floor.png',
    wall: '/assets/arena/wall.png',
    serverRack: '/assets/arena/server-rack.png',
    terminal: '/assets/arena/terminal.png',
  },
  /** Official product marks — one SVG per JetBrains tool. */
  upgrades: {
    idea: '/assets/upgrades/idea.svg',
    clion: '/assets/upgrades/clion.svg',
    junie: '/assets/upgrades/junie.svg',
    air: '/assets/upgrades/air.svg',
    pycharm: '/assets/upgrades/pycharm.svg',
    webstorm: '/assets/upgrades/webstorm.svg',
    rider: '/assets/upgrades/rider.svg',
    datagrip: '/assets/upgrades/datagrip.svg',
    goland: '/assets/upgrades/goland.svg',
    rustrover: '/assets/upgrades/rustrover.svg',
    phpstorm: '/assets/upgrades/phpstorm.svg',
    rubymine: '/assets/upgrades/rubymine.svg',
    teamcity: '/assets/upgrades/teamcity.svg',
    youtrack: '/assets/upgrades/youtrack.svg',
    qodana: '/assets/upgrades/qodana.svg',
    resharper: '/assets/upgrades/resharper.svg',
    dotmemory: '/assets/upgrades/dotmemory.svg',
    dottrace: '/assets/upgrades/dottrace.svg',
    dotcover: '/assets/upgrades/dotcover.svg',
    toolbox: '/assets/upgrades/toolbox.svg',
  },
  backgrounds: {
    menu: '/assets/backgrounds/menu.png',
    victory: '/assets/backgrounds/victory.png',
    defeat: '/assets/backgrounds/defeat.png',
  },
  audio: {
    background: '/assets/audio/background_audio.mp3',
    bullet: '/assets/audio/bullet.wav',
  },
  dirs: {
    audio: '/assets/audio/',
    fonts: '/assets/fonts/',
    ui: '/assets/ui/',
  },
} as const;

export type UpgradeIconKey = keyof typeof ASSETS.upgrades;
