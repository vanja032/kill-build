/**
 * liveHub — in-memory SSE fan-out for booth host realtime updates.
 */
import type { Response } from 'express';
import type { RecentRunEntry } from '@kill-build/shared';

type BoothEvent =
  | { type: 'failed'; run: RecentRunEntry }
  | { type: 'saved'; run: RecentRunEntry }
  | { type: 'ping' };

const clients = new Set<Response>();

export function subscribeBooth(res: Response): void {
  clients.add(res);
  res.on('close', () => {
    clients.delete(res);
  });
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
