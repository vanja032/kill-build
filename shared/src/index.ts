/**
 * @kill-build/shared — shared TypeScript contracts.
 * Run/API types used by both client and server (D-009, D-013, D-014).
 */

export type RunOutcome = 'saved' | 'failed_hp' | 'failed_time';

export type UpgradeId = 'idea' | 'clion' | 'junie';

export type EnemyType = 'bug' | 'techDebt';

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
  nickname: string;
  score: number;
  saved: boolean;
}

/** Body for GET /api/stats. */
export interface StatsResponse {
  totalSaved: number;
  highScore: HighScore | null;
  top10: TopScoreEntry[];
}

export interface ApiError {
  error: string;
}

export interface RunCreated {
  id: number;
}
