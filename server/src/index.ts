/**
 * server entry — Express API + static client for booth (D-007).
 * Listens on all interfaces. Body limit 100kb.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { runsRouter } from './routes/runs.js';
import { statsRouter } from './routes/stats.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT ?? 3000);
const app = express();

app.use(express.json({ limit: '100kb' }));
app.use('/api', runsRouter);
app.use('/api', statsRouter);

const clientDist = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get(/^(?!\/api).*/, (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) {
      res.status(404).send('Client build missing. Run npm run build -w client');
    }
  });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`KILL//BUILD server on http://0.0.0.0:${port}`);
});
