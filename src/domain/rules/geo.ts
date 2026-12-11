import type { Event, GeoCoordinates } from '../entities/Event';

/** Promień, w którym miejsce można odkryć. */
export const DISCOVERY_RADIUS_METERS = 25;

/**
 * Odległość w metrach między dwoma punktami GPS (wzór haversine).
 */
export function calculateDistanceMeters(a: GeoCoordinates, b: GeoCoordinates): number {
  const earthRadiusMeters = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Współrzędne miejsca albo null, jeśli ich brakuje lub są niepoprawne. */
export function getEventCoordinates(event: Event): GeoCoordinates | null {
  const { latitude, longitude } = event;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}

/** Odległość użytkownika od miejsca albo undefined, gdy nie da się jej policzyć. */
export function distanceToEvent(event: Event, user: GeoCoordinates | null): number | undefined {
  const target = getEventCoordinates(event);
  if (!user || !target) return undefined;
  return calculateDistanceMeters(user, target);
}

export function isWithinDiscoveryRadius(distanceMeters: number, radiusMeters = DISCOVERY_RADIUS_METERS): boolean {
  return Number.isFinite(distanceMeters) && distanceMeters <= radiusMeters;
}
