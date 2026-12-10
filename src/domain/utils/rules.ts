import type {
  FogOfWarQuest,
  GeoCoordinates,
  Quest,
} from "../entities/cityQuestEntities";

export const FOG_OF_WAR_RADIUS_METERS = 25;
export const XP_PER_LEVEL = 100;

/**
 * Oblicza odległość w metrach między dwoma punktami GPS (wzór Haversine).
 */
export function calculateDistanceMeters(
  a: GeoCoordinates,
  b: GeoCoordinates,
): number {
  const earthRadiusMeters = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);

  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));

  return Math.round(earthRadiusMeters * c * 10) / 10;
}

/**
 * Ocenia stan "Mgły Wojny" dla questu (próg <= 25 m).
 */
export function evaluateFogOfWar(
  quest: Quest,
  questCoords: GeoCoordinates | null,
  userCoords: GeoCoordinates | null,
  unlockRadiusMeters = FOG_OF_WAR_RADIUS_METERS,
): FogOfWarQuest {
  const distanceMeters =
    userCoords && questCoords
      ? calculateDistanceMeters(userCoords, questCoords)
      : null;

  const withinRadius =
    distanceMeters !== null && distanceMeters <= unlockRadiusMeters;
  const isFogged = !quest.isCompleted && !withinRadius;

  if (!isFogged) {
    return {
      quest,
      isFogged: false,
      distanceMeters,
      unlockRadiusMeters,
    };
  }

  return {
    quest: {
      ...quest,
      title: `Nieodkryty punkt (${quest.title})`,
      description: `Zbliż się na odległość ≤ ${unlockRadiusMeters} m, aby odkryć szczegóły zadania.`,
    },
    isFogged: true,
    distanceMeters,
    unlockRadiusMeters,
  };
}

/**
 * Wyznacza poziom gracza na podstawie łącznego XP.
 */
export function calculateLevel(xp: number): number {
  const safeXp = Math.max(0, Number.isFinite(xp) ? xp : 0);
  return Math.floor(safeXp / XP_PER_LEVEL) + 1;
}

/**
 * Bezpieczne parsowanie daty do formatu ISO-8601 UTC.
 * Zwraca null, gdy wartość jest pusta lub nieprawidłowa.
 */
export function parseIsoUtcOrNull(input?: string | null): string | null {
  if (input === null || input === undefined) return null;
  const trimmed = String(input).trim();
  if (!trimmed) return null;

  const plMatch =
    /^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(
      trimmed,
    );
  if (plMatch) {
    const day = Number(plMatch[1]);
    const month = Number(plMatch[2]) - 1;
    const year = Number(plMatch[3]);
    const hour = plMatch[4] ? Number(plMatch[4]) : 0;
    const minute = plMatch[5] ? Number(plMatch[5]) : 0;
    const second = plMatch[6] ? Number(plMatch[6]) : 0;
    const utcMs = Date.UTC(year, month, day, hour, minute, second, 0);
    const d = new Date(utcMs);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}
