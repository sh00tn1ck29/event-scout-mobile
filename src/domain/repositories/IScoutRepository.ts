import type { Event } from '../entities/Event';

/**
 * Kontrakt warstwy danych. Domena i use case'y znają tylko ten interfejs;
 * implementacje (SQLite, pamięć do testów) są w src/infrastructure.
 */
export interface IScoutRepository {
  /** Wszystkie miejsca razem ze stanem odkrycia. */
  getEvents(): Promise<Event[]>;
  getFavoriteIds(): Promise<string[]>;
  /** Zapisuje konkretną wartość. Promise kończy się po zapisie; błąd zapisu odrzuca Promise. */
  setFavorite(eventId: string, isFavorite: boolean): Promise<void>;
  /** Zapisuje odkrycie miejsca. Ponowne odkrycie tego samego miejsca nic nie zmienia. */
  markDiscovered(eventId: string, discoveredAtIso: string, distanceMeters: number): Promise<void>;
}
