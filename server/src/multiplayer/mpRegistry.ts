/**
 * Process-wide handle so Express booth routes can read live room stats.
 */
import type { RoomManager } from './RoomManager.js';

let rooms: RoomManager | null = null;

export function setRoomManager(manager: RoomManager): void {
  rooms = manager;
}

export function getRoomManager(): RoomManager | null {
  return rooms;
}

export interface BoothLobbySnapshot {
  rooms: number;
  players: number;
  /** Non-sandbox co-op seats currently connected. */
  coopPlayers: number;
  coopRooms: number;
}

export function boothLobbySnapshot(): BoothLobbySnapshot {
  const manager = rooms;
  if (!manager) {
    return { rooms: 0, players: 0, coopPlayers: 0, coopRooms: 0 };
  }
  let coopPlayers = 0;
  let coopRooms = 0;
  for (const room of manager.activeRooms()) {
    if (room.sim.sandbox) {
      continue;
    }
    const n = room.connectedPlayers();
    if (n > 0 || room.state === 'WAITING' || room.state === 'RUNNING') {
      coopRooms += 1;
      coopPlayers += n;
    }
  }
  const stats = manager.stats();
  return {
    rooms: stats.rooms,
    players: stats.players,
    coopPlayers,
    coopRooms,
  };
}
