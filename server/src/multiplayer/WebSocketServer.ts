/**
 * Native ws server on path /ws — same HTTP server as Express.
 */
import type { Server as HttpServer } from 'node:http';
import type { ClientMessage } from '@kill-build/shared';
import { WebSocketServer as WsServer } from 'ws';
import { publishLobby } from '../booth/liveHub.js';
import { boothLobbySnapshot, setRoomManager } from './mpRegistry.js';
import { RoomManager } from './RoomManager.js';
import { SimulationScheduler } from './SimulationScheduler.js';

function parseClientMessage(raw: Buffer | ArrayBuffer | Buffer[] | string): ClientMessage | null {
  try {
    const text =
      typeof raw === 'string'
        ? raw
        : Buffer.isBuffer(raw)
          ? raw.toString('utf8')
          : Array.isArray(raw)
            ? Buffer.concat(raw).toString('utf8')
            : Buffer.from(raw).toString('utf8');
    const data = JSON.parse(text) as ClientMessage;
    if (!data || typeof data !== 'object' || typeof (data as { type?: unknown }).type !== 'string') {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function attachMultiplayer(server: HttpServer): {
  rooms: RoomManager;
  scheduler: SimulationScheduler;
  wss: WsServer;
} {
  const rooms = new RoomManager();
  setRoomManager(rooms);
  const scheduler = new SimulationScheduler(rooms);
  scheduler.start();

  // Booth host live strip — ~0.5 Hz lobby pulse (cheap JSON).
  let lastLobbyKey = '';
  setInterval(() => {
    const snap = boothLobbySnapshot();
    const key = `${snap.coopRooms}:${snap.coopPlayers}:${snap.rooms}:${snap.players}`;
    if (key === lastLobbyKey) {
      return;
    }
    lastLobbyKey = key;
    publishLobby(snap);
  }, 2000);

  const wss = new WsServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    // Room is assigned on JOIN_ROOM so sandbox vs normal can diverge.
    let joined = false;

    ws.on('message', (raw) => {
      const msg = parseClientMessage(raw);
      if (!msg) {
        ws.send(
          JSON.stringify({
            type: 'ERROR',
            code: 'BAD_MESSAGE',
            message: 'Invalid JSON message',
          }),
        );
        return;
      }

      if (msg.type === 'JOIN_ROOM' && !joined) {
        const preferSandbox = Boolean(msg.sandbox?.enabled);
        const room = rooms.assignRoom(preferSandbox);
        rooms.bindSocket(ws, room);
        joined = true;
        room.handleMessage(ws, msg, performance.now());
        return;
      }

      const room = rooms.roomFor(ws);
      if (!room) {
        ws.send(
          JSON.stringify({
            type: 'ERROR',
            code: 'NOT_JOINED',
            message: 'Send JOIN_ROOM first',
          }),
        );
        return;
      }
      room.handleMessage(ws, msg, performance.now());
    });

    ws.on('close', () => {
      const room = rooms.unbindSocket(ws);
      room?.handleDisconnect(ws, performance.now());
    });

    ws.on('error', () => {
      const room = rooms.unbindSocket(ws);
      room?.handleDisconnect(ws, performance.now());
    });
  });

  console.log('Multiplayer WebSocket listening on /ws');
  return { rooms, scheduler, wss };
}
