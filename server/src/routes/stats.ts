/**
 * routes/stats — GET /api/stats
 */
import { Router } from 'express';
import type { StatsResponse } from '@kill-build/shared';
import { getHighScore, getTop10, getTotalSaved } from '../db/index.js';

export const statsRouter = Router();

statsRouter.get('/stats', (_req, res) => {
  try {
    const payload: StatsResponse = {
      totalSaved: getTotalSaved(),
      highScore: getHighScore(),
      top10: getTop10(),
    };
    res.status(200).json(payload);
  } catch {
    res.status(500).json({ error: 'Failed to load stats' });
  }
});
