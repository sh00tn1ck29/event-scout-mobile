import { createStore } from 'zustand/vanilla';
import type { Event } from '../../types/event';
import type { IScoutRepository } from '../domain/repositories/IScoutRepository';

export interface ScoutState {
  events: Event[];
  favoriteIds: ReadonlySet<string>;
  pendingFavoriteIds: ReadonlySet<string>;
  isLoading: boolean;
  isLoaded: boolean;
  error: string | null;
  favoriteError: string | null;
  load: () => Promise<void>;
  toggleFavorite: (eventId: string) => Promise<boolean>;
  clearFavoriteError: () => void;
}

export function createScoutStore(repository: IScoutRepository) {
  let loading: Promise<void> | undefined;
  return createStore<ScoutState>((set, get) => ({
    events: [], favoriteIds: new Set(), pendingFavoriteIds: new Set(),
    isLoading: true, isLoaded: false, error: null, favoriteError: null,
    load: () => {
      if (loading) return loading;
      if (get().isLoaded) return Promise.resolve();
      set({ isLoading: true, error: null });
      loading = Promise.resolve().then(async () => {
        try {
          const [events, ids] = await Promise.all([repository.getEvents(), repository.getFavoriteIds()]);
          set({ events, favoriteIds: new Set(ids), isLoaded: true });
        } catch {
          set({ error: 'Nie udało się wczytać miejsc i ulubionych. Spróbuj ponownie.' });
        } finally {
          set({ isLoading: false });
          loading = undefined;
        }
      });
      return loading;
    },
    toggleFavorite: async (eventId) => {
      // Avoid out-of-order writes on repeated taps on the same place.
      if (!get().isLoaded || get().pendingFavoriteIds.has(eventId)) return false;
      const wasFavorite = get().favoriteIds.has(eventId);
      set((state) => {
        const favoriteIds = new Set(state.favoriteIds);
        if (wasFavorite) favoriteIds.delete(eventId);
        else favoriteIds.add(eventId);
        return { favoriteIds, pendingFavoriteIds: new Set([...state.pendingFavoriteIds, eventId]), favoriteError: null };
      });
      try {
        await repository.setFavorite(eventId, !wasFavorite);
        return true;
      } catch {
        set((state) => {
          // Roll back only this place, preserving other concurrent saves.
          const favoriteIds = new Set(state.favoriteIds);
          if (wasFavorite) favoriteIds.add(eventId);
          else favoriteIds.delete(eventId);
          return { favoriteIds, favoriteError: 'Nie udało się zapisać ulubionych. Cofnięto zmianę — spróbuj ponownie.' };
        });
        return false;
      } finally {
        set((state) => {
          const pendingFavoriteIds = new Set(state.pendingFavoriteIds);
          pendingFavoriteIds.delete(eventId);
          return { pendingFavoriteIds };
        });
      }
    },
    clearFavoriteError: () => set({ favoriteError: null }),
  }));
}

export const selectTotalXp = (state: ScoutState) => state.events.reduce((xp, event) => xp + (event.isDiscovered ? event.xp : 0), 0);
