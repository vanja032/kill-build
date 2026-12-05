/**
 * routes/runs — POST /api/runs
 */
import { Router } from 'express';
import { insertRun } from '../db/index.js';
import { validateRunPayload } from '../validation/runPayload.js';

export const runsRouter = Router();

runsRouter.post('/runs', (req, res) => {
  const parsed = validateRunPayload(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const id = insertRun(parsed.value);
    res.status(201).json({ id });
  } catch {
    res.status(500).json({ error: 'Failed to save run' });
  }
});
