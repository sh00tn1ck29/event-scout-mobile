import { useEffect, useState, useCallback } from "react";
import {
  getPlaces,
  getPlacesInBoundingBox,
  toggleFavoriteDb,
  getQuests,
  getUserXp,
  getDiscoveries,
  recordDiscovery,
  PlaceRecord,
  BoundingBox,
  QuestItem,
  UserXpState,
  DiscoveryItem,
} from "../database/eventRepository";
import { syncGdanskCityData } from "../services/gdanskApiService";

export type EventItemWithFavorite = PlaceRecord;

interface EventsState {
  events: PlaceRecord[];
  quests: QuestItem[];
  discoveries: DiscoveryItem[];
  userXp: UserXpState;
  isLoading: boolean;
  isOfflineCache: boolean;
  error: string | null;
  warnings: string[];
  refetchEvents: () => Promise<void>;
  toggleFavorite: (id: string) => void;
  filterByBoundingBox: (box: BoundingBox) => PlaceRecord[];
  unlockDiscovery: (placeId: string, note?: string, xpReward?: number) => void;
}

export function useEvents(userId = "default_user"): EventsState {
  const [events, setEvents] = useState<PlaceRecord[]>([]);
  const [quests, setQuests] = useState<QuestItem[]>([]);
  const [discoveries, setDiscoveries] = useState<DiscoveryItem[]>([]);
  const [userXp, setUserXp] = useState<UserXpState>(() => getUserXp(userId));
  const [isLoading, setIsLoading] = useState(true);
  const [isOfflineCache, setIsOfflineCache] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  const loadOfflineState = useCallback(() => {
    setEvents(getPlaces(userId));
    setQuests(getQuests());
    setDiscoveries(getDiscoveries(userId));
    setUserXp(getUserXp(userId));
  }, [userId]);

  const refetchEvents = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    // 1. Natychmiastowy odczyt offline z SQLite (działa bez internetu)
    loadOfflineState();

    // 2. Próba dociągnięcia świeżych danych Gdańska, ZTM i TRISTAR
    try {
      const syncResult = await syncGdanskCityData(userId);
      setEvents(syncResult.places);
      setIsOfflineCache(syncResult.fromCache);
      setWarnings(syncResult.warnings);
    } catch {
      setIsOfflineCache(true);
      setError(
        "Błąd synchronizacji sieciowej — wyświetlono dane zapisane offline.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [loadOfflineState, userId]);

  useEffect(() => {
    refetchEvents();
  }, [refetchEvents]);

  const toggleFavorite = (id: string) => {
    setEvents((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const current = Boolean(item.isFavorite);
          const next = toggleFavoriteDb(id, current, userId);
          return { ...item, isFavorite: next };
        }
        return item;
      }),
    );
  };

  const filterByBoundingBox = (box: BoundingBox): PlaceRecord[] => {
    return getPlacesInBoundingBox(box, userId);
  };

  const unlockDiscovery = (placeId: string, note = "", xpReward = 50) => {
    const created = recordDiscovery(placeId, { userId, note, xpReward });
    if (created) {
      setDiscoveries(getDiscoveries(userId));
      setUserXp(getUserXp(userId));
    }
  };

  return {
    events,
    quests,
    discoveries,
    userXp,
    isLoading,
    isOfflineCache,
    error,
    warnings,
    refetchEvents,
    toggleFavorite,
    filterByBoundingBox,
    unlockDiscovery,
  };
}
