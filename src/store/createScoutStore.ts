import { createStore } from 'zustand/vanilla';
import type { Event, GeoCoordinates } from '../domain/entities/Event';
import { calculateTotalXp } from '../domain/rules/progress';
import type { DiscoverResult, ScoutUseCases } from '../use-cases';

export interface ScoutState {
  events: Event[];
  favoriteIds: ReadonlySet<string>;
  pendingFavoriteIds: ReadonlySet<string>;
  discoveringId: string | null;
  isLoading: boolean;
  isLoaded: boolean;
  error: string | null;
  favoriteError: string | null;
  load: () => Promise<void>;
  toggleFavorite: (eventId: string) => Promise<boolean>;
  discover: (eventId: string, userCoords: GeoCoordinates) => Promise<DiscoverResult | null>;
  clearFavoriteError: () => void;
}

/**
 * Stan aplikacji (warstwa prezentacji). Store nie zna SQLite ani API —
 * wywołuje wyłącznie use case'y, które dostaje z zewnątrz (src/di/container.ts).
 */
export function createScoutStore(useCases: ScoutUseCases) {
  let loading: Promise<void> | undefined;
  return createStore<ScoutState>((set, get) => ({
    events: [], favoriteIds: new Set(), pendingFavoriteIds: new Set(), discoveringId: null,
    isLoading: true, isLoaded: false, error: null, favoriteError: null,

    load: () => {
      if (loading) return loading;
      if (get().isLoaded) return Promise.resolve();
      set({ isLoading: true, error: null });
      loading = Promise.resolve().then(async () => {
        try {
          const { events, favoriteIds } = await useCases.loadScoutData.execute();
          set({ events, favoriteIds: new Set(favoriteIds), isLoaded: true });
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
        await useCases.toggleFavorite.execute(eventId, !wasFavorite);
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

    discover: async (eventId, userCoords) => {
      const event = get().events.find((item) => item.id === eventId);
      if (!event || get().discoveringId) return null;
      set({ discoveringId: eventId });
      try {
        const result = await useCases.discoverEvent.execute(event, userCoords);
        if (result.ok) {
          set((state) => ({
            events: state.events.map((item) => (item.id === eventId ? { ...item, isDiscovered: true } : item)),
          }));
        }
        return result;
      } catch {
        return { ok: false, reason: 'save-failed', message: 'Nie udało się zapisać odkrycia. Spróbuj ponownie.' };
      } finally {
        set({ discoveringId: null });
      }
    },

    clearFavoriteError: () => set({ favoriteError: null }),
  }));
}

export const selectTotalXp = (state: ScoutState) => calculateTotalXp(state.events);
