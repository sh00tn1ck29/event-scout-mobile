import type { Event } from '../../../types/event';
import type { IScoutRepository } from '../../domain/repositories/IScoutRepository';

/** Temporary preview adapter; no persistence across app restarts. */
export class PreviewScoutRepository implements IScoutRepository {
  private readonly favorites = new Set<string>();
  private readonly events: Event[];
  constructor(events: Event[]) { this.events = events; }
  async getEvents() { return this.events; }
  async getFavoriteIds() { return [...this.favorites]; }
  async setFavorite(eventId: string, isFavorite: boolean) {
    if (isFavorite) this.favorites.add(eventId);
    else this.favorites.delete(eventId);
  }
}
