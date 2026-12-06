/**
 * @kill-build/shared — shared TypeScript contracts.
 * Run/API types used by both client and server (D-009, D-013, D-014).
 * Multiplayer protocol + pure sim helpers (D-023).
 */

export * from './protocol/index.js';
export * from './sim/index.js';

export type RunOutcome = 'saved' | 'failed_hp' | 'failed_time';

/** JetBrains product lines used for upgrade chains / icons. */
export type ProductId =
  | 'idea'
  | 'clion'
  | 'junie'
  | 'air'
  | 'pycharm'
  | 'webstorm'
  | 'rider'
  | 'datagrip'
  | 'goland'
  | 'rustrover'
  | 'phpstorm'
  | 'rubymine'
  | 'teamcity'
  | 'youtrack'
  | 'qodana'
  | 'resharper'
  | 'dotmemory'
  | 'dottrace'
  | 'dotcover'
  | 'toolbox';

/**
 * Unique power IDs (one pick = one power). Linear chains use `requires`.
 * Kept as string so new defs do not force shared package churn every card.
 */
export type UpgradeId = string;

export type EnemyType =
  | 'bug'
  | 'techDebt'
  | 'criticalBug'
  | 'memoryLeak'
  | 'productionError'
  | 'clientRequest'
  | 'scopeCreep';

/** Body for POST /api/runs (camelCase JSON). */
export interface RunSubmit {
  nickname: string;
  score: number;
  kills: number;
  timeLeft: number;
  saved: boolean;
}

export interface HighScore {
  nickname: string;
  score: number;
}

export interface TopScoreEntry {
  id?: number;
  nickname: string;
  score: number;
  saved: boolean;
}

/** Run row for booth displays (wins list / graveyard). */
export interface RecentRunEntry {
  id: number;
  nickname: string;
  score: number;
}

/** @deprecated Use RecentRunEntry — kept alias for clarity in booth code. */
export type FailedRunEntry = RecentRunEntry;

/** Body for GET /api/stats. */
export interface StatsResponse {
  totalSaved: number;
  highScore: HighScore | null;
  /** Best scores for the booth QR screen leaderboard. */
  top10: TopScoreEntry[];
  /** Newest successful runs (optional feeds); booth leaderboard uses `top10`. */
  recentSaved: RecentRunEntry[];
  /** Newest failed runs first — booth host animates these as dead players. */
  recentFailed: RecentRunEntry[];
}

export interface ApiError {
  error: string;
}

export interface RunCreated {
  id: number;
}

/** Body for GET /api/booth (LAN URLs + QR for phones, D-007). */
export interface BoothInfo {
  port: number;
  /** Player game URL. Same host and port as the booth page that requested it. */
  primaryUrl: string;
  /** All non-internal IPv4 URLs the booth laptop is reachable on. */
  urls: string[];
  /** PNG data URL of the QR encoding `primaryUrl`. */
  qrDataUrl: string;
}
