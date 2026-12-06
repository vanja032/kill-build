/**
 * server entry — Express API + player game + booth host page (D-007).
 * Multiplayer WebSocket on /ws (D-023). Listens on all interfaces. Body limit 100kb.
 */
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { boothRouter } from './routes/booth.js';
import { runsRouter } from './routes/runs.js';
import { statsRouter } from './routes/stats.js';
import { listLanUrls } from './booth/lanUrls.js';
import { attachMultiplayer } from './multiplayer/WebSocketServer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT ?? 3000);
const app = express();

app.use(express.json({ limit: '100kb' }));
app.use('/api', boothRouter);
app.use('/api', runsRouter);
app.use('/api', statsRouter);

const clientDist = path.resolve(__dirname, '../../client/dist');

/** Big-screen host UI — independent from the player Phaser game. */
app.get(['/booth', '/booth/'], (_req, res) => {
  res.sendFile(path.join(clientDist, 'booth.html'), (err) => {
    if (err) {
      res.status(404).send('Booth page missing. Run npm run build -w client');
    }
  });
});

app.use(express.static(clientDist));

app.get(/^(?!\/api).*/, (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) {
      res.status(404).send('Client build missing. Run npm run build -w client');
    }
  });
});

const server = http.createServer(app);
attachMultiplayer(server);

server.listen(port, '0.0.0.0', () => {
  console.log(`KILL//BUILD server on http://0.0.0.0:${port}`);
  const lan = listLanUrls(port);
  const base = lan[0] ?? `http://127.0.0.1:${port}`;
  console.log(`Player game (QR target): ${base}/`);
  console.log(`Booth host display:      ${base}/booth`);
  console.log(`Multiplayer WebSocket:   ${base.replace(/^http/, 'ws')}/ws`);
});
