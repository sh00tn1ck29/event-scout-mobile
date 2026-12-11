import type { Event } from '../../domain/entities/Event';
import type { IScoutRepository } from '../../domain/repositories/IScoutRepository';

/**
 * Repozytorium w pamięci — do testów i podglądu bez bazy.
 * Restart aplikacji kasuje ulubione i odkrycia.
 */
export class PreviewScoutRepository implements IScoutRepository {
  private readonly favorites = new Set<string>();
  private readonly discovered = new Set<string>();
  private readonly events: Event[];

  constructor(events: Event[]) {
    this.events = events;
  }

  async getEvents() {
    return this.events.map((event) => ({ ...event, isDiscovered: this.discovered.has(event.id) }));
  }

  async getFavoriteIds() {
    return [...this.favorites];
  }

  async setFavorite(eventId: string, isFavorite: boolean) {
    if (isFavorite) this.favorites.add(eventId);
    else this.favorites.delete(eventId);
  }

  async markDiscovered(eventId: string, _discoveredAtIso: string, _distanceMeters: number) {
    this.discovered.add(eventId);
  }
}
