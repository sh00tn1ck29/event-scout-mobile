import { createContext, useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import type { LocationStatus } from '../components/ProximityRadar';
import { calculateDistanceMeters } from '../src/domain/rules/geo';

export interface UserCoordinates {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
}

export interface LocationContextValue {
  coords: UserCoordinates | null;
  locationStatus: LocationStatus;
  refreshLocation: () => Promise<void>;
  getDistanceTo: (targetLat?: number, targetLon?: number) => number | undefined;
}

const LOCATION_MAX_AGE_MS = 30_000;

export const LocationContext = createContext<LocationContextValue | undefined>(undefined);

/**
 * Jedno źródło pozycji GPS dla całej aplikacji.
 * Wcześniej każdy ekran uruchamiał własne `watchPositionAsync` — przy czterech
 * zamontowanych ekranach GPS działał czterokrotnie. Teraz subskrypcja jest jedna.
 */
export function LocationProvider({ children }: PropsWithChildren) {
  const [coords, setCoords] = useState<UserCoordinates | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('loading');
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const mountedRef = useRef(true);

  const stopWatching = useCallback(() => {
    subscriptionRef.current?.remove();
    subscriptionRef.current = null;
  }, []);

  const applyPosition = useCallback((position: Location.LocationObject) => {
    if (!mountedRef.current) return;
    setCoords({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy ?? null,
      timestamp: position.timestamp,
    });
    setLocationStatus('ready');
  }, []);

  const startTracking = useCallback(async () => {
    stopWatching();
    if (!mountedRef.current) return;
    setLocationStatus('loading');

    try {
      if (!(await Location.hasServicesEnabledAsync())) {
        if (!mountedRef.current) return;
        setCoords(null);
        setLocationStatus('disabled');
        return;
      }

      const existing = await Location.getForegroundPermissionsAsync();
      let status = existing.status;
      if (status !== 'granted' && existing.canAskAgain) {
        status = (await Location.requestForegroundPermissionsAsync()).status;
      }
      if (!mountedRef.current) return;
      if (status !== 'granted') {
        setCoords(null);
        setLocationStatus('denied');
        return;
      }

      const lastKnown = await Location.getLastKnownPositionAsync({ maxAge: LOCATION_MAX_AGE_MS });
      if (lastKnown) applyPosition(lastKnown);

      const subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 4000, distanceInterval: 3 },
        applyPosition,
      );
      if (!mountedRef.current) {
        subscription.remove();
        return;
      }
      subscriptionRef.current = subscription;
    } catch {
      if (!mountedRef.current) return;
      setCoords(null);
      setLocationStatus('unavailable');
    }
  }, [applyPosition, stopWatching]);

  useEffect(() => {
    mountedRef.current = true;
    void startTracking();

    // Oszczędzanie baterii: GPS tylko wtedy, gdy aplikacja jest na pierwszym planie.
    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') void startTracking();
      else stopWatching();
    });

    return () => {
      mountedRef.current = false;
      appStateSubscription.remove();
      stopWatching();
    };
  }, [startTracking, stopWatching]);

  const getDistanceTo = useCallback(
    (targetLat?: number, targetLon?: number): number | undefined => {
      if (locationStatus !== 'ready' || !coords) return undefined;
      if (typeof targetLat !== 'number' || typeof targetLon !== 'number') return undefined;
      if (!Number.isFinite(targetLat) || !Number.isFinite(targetLon)) return undefined;
      // Nie pokazujemy odległości z przestarzałego pomiaru.
      if (Date.now() - coords.timestamp > LOCATION_MAX_AGE_MS * 2) return undefined;
      return calculateDistanceMeters(coords, { latitude: targetLat, longitude: targetLon });
    },
    [coords, locationStatus],
  );

  const value = useMemo(
    () => ({ coords, locationStatus, refreshLocation: startTracking, getDistanceTo }),
    [coords, locationStatus, startTracking, getDistanceTo],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}
