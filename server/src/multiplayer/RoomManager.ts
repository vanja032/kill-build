/**
 * Assigns clients to isolated rooms (max 5 players each).
 */
import type { WebSocket } from 'ws';
import { GameRoom } from './GameRoom.js';

export class RoomManager {
  private rooms = new Map<string, GameRoom>();
  private socketRoom = new Map<WebSocket, GameRoom>();

  /** Prefer a non-full RUNNING/WAITING room; else create. */
  assignRoom(preferSandbox = false): GameRoom {
    for (const room of this.rooms.values()) {
      if (room.isDisposed) {
        continue;
      }
      if (!room.hasCapacity()) {
        continue;
      }
      // Always isolate sandbox rooms from co-op gameplay rooms.
      if (preferSandbox !== room.sim.sandbox) {
        continue;
      }
      return room;
    }
    const room = new GameRoom();
    this.rooms.set(room.id, room);
    return room;
  }

  bindSocket(ws: WebSocket, room: GameRoom): void {
    room.attachSocket(ws);
    this.socketRoom.set(ws, room);
  }

  roomFor(ws: WebSocket): GameRoom | undefined {
    return this.socketRoom.get(ws);
  }

  unbindSocket(ws: WebSocket): GameRoom | undefined {
    const room = this.socketRoom.get(ws);
    this.socketRoom.delete(ws);
    return room;
  }

  activeRooms(): GameRoom[] {
    const live: GameRoom[] = [];
    for (const [id, room] of this.rooms) {
      if (room.isDisposed) {
        this.rooms.delete(id);
        continue;
      }
      live.push(room);
    }
    return live;
  }

  stats(): { rooms: number; players: number } {
    let players = 0;
    const rooms = this.activeRooms();
    for (const room of rooms) {
      players += room.connectedPlayers();
    }
    return { rooms: rooms.length, players };
  }
}
