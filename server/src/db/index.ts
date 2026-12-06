/**
 * db — SQLite via node:sqlite DatabaseSync and parameterized queries for runs (D-009).
 * Built-in driver: better-sqlite3 failed to native-build on Node 26 / Windows.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dataDir = path.resolve(process.cwd(), 'data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'kill-build.sqlite');
export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nickname TEXT NOT NULL,
    score INTEGER NOT NULL,
    kills INTEGER NOT NULL,
    time_left INTEGER NOT NULL,
    saved INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export function insertRun(input: {
  nickname: string;
  score: number;
  kills: number;
  timeLeft: number;
  saved: boolean;
}): number {
  const info = db
    .prepare(
      `INSERT INTO runs (nickname, score, kills, time_left, saved)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(
      input.nickname,
      input.score,
      input.kills,
      input.timeLeft,
      input.saved ? 1 : 0,
    );
  return Number(info.lastInsertRowid);
}

export function getTotalSaved(): number {
  const row = db.prepare(`SELECT COUNT(*) AS c FROM runs WHERE saved = 1`).get() as
    | { c: number }
    | undefined;
  return row?.c ?? 0;
}

export function getHighScore(): { nickname: string; score: number } | null {
  const row = db
    .prepare(`SELECT nickname, score FROM runs ORDER BY score DESC, id ASC LIMIT 1`)
    .get() as { nickname: string; score: number } | undefined;
  return row ?? null;
}

export function getTop10(): Array<{
  id: number;
  nickname: string;
  score: number;
  saved: boolean;
}> {
  const rows = db
    .prepare(
      `SELECT id, nickname, score, saved FROM runs ORDER BY score DESC, id ASC LIMIT 10`,
    )
    .all() as Array<{ id: number; nickname: string; score: number; saved: number }>;
  return rows.map((r) => ({
    id: Number(r.id),
    nickname: r.nickname,
    score: r.score,
    saved: r.saved === 1,
  }));
}

function getRecentBySaved(
  saved: boolean,
  limit: number,
): Array<{ id: number; nickname: string; score: number }> {
  const rows = db
    .prepare(
      `SELECT id, nickname, score FROM runs
       WHERE saved = ?
       ORDER BY id DESC
       LIMIT ?`,
    )
    .all(saved ? 1 : 0, limit) as Array<{ id: number; nickname: string; score: number }>;
  return rows.map((r) => ({
    id: Number(r.id),
    nickname: r.nickname,
    score: r.score,
  }));
}

/** Newest wins for the booth “last winners” list. */
export function getRecentSaved(limit = 10): Array<{ id: number; nickname: string; score: number }> {
  return getRecentBySaved(true, limit);
}

/** Newest failed runs for the booth graveyard (saved = 0). */
export function getRecentFailed(
  limit = 200,
): Array<{ id: number; nickname: string; score: number }> {
  return getRecentBySaved(false, limit);
}
