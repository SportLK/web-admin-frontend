import { io, Socket } from 'socket.io-client';
import { WS_URL } from '../../lib/config';
import { Match, MatchScorecard } from '../types';

export interface ScoreUpdatedEvent {
  matchId: string;
  score: MatchScorecard;
  timestamp: string;
}

export interface StatusChangedEvent {
  matchId: string;
  match: Match;
  timestamp: string;
}

/**
 * One shared connection, open only while a page listens and the tab is visible.
 * Socket.IO keeps retrying on its own; every `on…`
 * method returns a function that removes only the listener it added.
 */
class AdminSocketService {
  private socket: Socket | null = null;
  private listeners = 0;

  private connect(): Socket {
    if (!this.socket) {
      this.socket = io(WS_URL, {
        transports: ['websocket'],
        reconnectionDelay: 1000,
        reconnectionDelayMax: 15000,
      });
      document.addEventListener('visibilitychange', () => this.openOrClose());
    }
    return this.socket;
  }

  private openOrClose() {
    if (this.listeners === 0 || document.hidden) this.socket?.disconnect();
    else if (!this.socket?.active) this.socket?.connect();
  }

  private listen<T>(event: string, callback: (payload: T) => void): () => void {
    const socket = this.connect();
    socket.on(event, callback as (payload: unknown) => void);
    this.listeners += 1;
    this.openOrClose();
    return () => {
      socket.off(event, callback as (payload: unknown) => void);
      this.listeners -= 1;
      this.openOrClose();
    };
  }

  onScoreUpdated(callback: (payload: ScoreUpdatedEvent) => void) {
    return this.listen('scoreUpdated', callback);
  }

  onStatusChanged(callback: (payload: StatusChangedEvent) => void) {
    return this.listen('matchStatusChanged', callback);
  }

  /** Runs after a dropped connection comes back, when events may have been missed. */
  onReconnected(callback: () => void) {
    const { io: manager } = this.connect();
    manager.on('reconnect', callback);
    return () => {
      manager.off('reconnect', callback);
    };
  }
}

export const adminSocket = new AdminSocketService();
