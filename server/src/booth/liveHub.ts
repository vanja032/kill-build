/**
 * liveHub — in-memory SSE fan-out for booth host realtime updates.
 */
import type { Response } from 'express';
import type { RecentRunEntry } from '@kill-build/shared';
import { boothLobbySnapshot } from '../multiplayer/mpRegistry.js';

export type BoothLobbyEvent = {
  type: 'lobby';
  rooms: number;
  players: number;
  coopRooms: number;
  coopPlayers: number;
};

type BoothEvent =
  | { type: 'failed'; run: RecentRunEntry }
  | { type: 'saved'; run: RecentRunEntry }
  | BoothLobbyEvent
  | { type: 'ping' };

const clients = new Set<Response>();

export function subscribeBooth(res: Response): void {
  clients.add(res);
  res.on('close', () => {
    clients.delete(res);
  });
  // Seed lobby so host UI is correct before the next change pulse.
  try {
    const snap = boothLobbySnapshot();
    res.write(
      `data: ${JSON.stringify({
        type: 'lobby',
        rooms: snap.rooms,
        players: snap.players,
        coopRooms: snap.coopRooms,
        coopPlayers: snap.coopPlayers,
      })}\n\n`,
    );
  } catch {
    // ignore
  }
}

export function publishBooth(event: BoothEvent): void {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const client of clients) {
    try {
      client.write(payload);
    } catch {
      clients.delete(client);
    }
  }
}

export function publishFailedRun(run: RecentRunEntry): void {
  publishBooth({ type: 'failed', run });
}

export function publishSavedRun(run: RecentRunEntry): void {
  publishBooth({ type: 'saved', run });
}

export function publishLobby(snap: {
  rooms: number;
  players: number;
  coopRooms: number;
  coopPlayers: number;
}): void {
  publishBooth({
    type: 'lobby',
    rooms: snap.rooms,
    players: snap.players,
    coopRooms: snap.coopRooms,
    coopPlayers: snap.coopPlayers,
  });
}
