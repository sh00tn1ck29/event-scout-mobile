import type { Event } from '../../../types/event';

/** Data contract; implementation may use SQLite without coupling UI to it. */
export interface IScoutRepository {
  getEvents(): Promise<Event[]>;
  getFavoriteIds(): Promise<string[]>;
  setFavorite(eventId: string, isFavorite: boolean): Promise<void>;
}
