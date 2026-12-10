import db from "./db";
import type { Event } from "../types/event";

export type PlaceSource = "local" | "gdansk" | "ztm" | "tristar";

export interface PlaceRecord extends Event {
  source: PlaceSource;
  updatedAt: string;
  isFavorite?: boolean;
}

export interface BoundingBox {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
}

export interface QuestItem {
  id: string;
  placeId: string | null;
  title: string;
  description: string;
  xpReward: number;
  isCompleted: boolean;
  completedAt: string | null;
}

export interface DiscoveryItem {
  id: string;
  userId: string;
  placeId: string;
  discoveredAt: string;
  note: string;
}

export interface UserXpState {
  userId: string;
  xp: number;
  level: number;
  updatedAt: string;
}

function mapRowToPlace(row: any): PlaceRecord {
  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
    category: String(row.category ?? "Ogólne"),
    source: (row.source as PlaceSource) || "local",
    date: String(row.date ?? ""),
    time: String(row.time ?? ""),
    location: String(row.location ?? ""),
    imageUrl: row.imageUrl ? String(row.imageUrl) : undefined,
    latitude: typeof row.latitude === "number" ? row.latitude : undefined,
    longitude: typeof row.longitude === "number" ? row.longitude : undefined,
    updatedAt: String(row.updatedAt ?? new Date().toISOString()),
    isFavorite: Boolean(row.isFavorite),
  };
}

/**
 * Pobiera miejsca z tabeli `places` (opcjonalnie z informacją o ulubionych dla danego użytkownika).
 */
export function getPlaces(userId = "default_user"): PlaceRecord[] {
  try {
    const rows = db.getAllSync(
      `SELECT p.*,
              CASE WHEN f.placeId IS NOT NULL THEN 1 ELSE 0 END AS isFavorite
       FROM places p
       LEFT JOIN favorites f ON f.placeId = p.id AND f.userId = ?
       ORDER BY p.date ASC, p.title ASC;`,
      [userId],
    ) as any[];

    return rows.map(mapRowToPlace);
  } catch (error) {
    console.error("Błąd podczas pobierania miejsc z bazy:", error);
    return [];
  }
}

/**
 * Zapisuje lub aktualizuje pojedyncze miejsce / wydarzenie w tabeli `places`.
 */
export function upsertPlace(
  place: Event & {
    source?: PlaceSource;
    updatedAt?: string;
    isFavorite?: boolean;
  },
  userId = "default_user",
): void {
  try {
    const nowIso = new Date().toISOString();
    const source: PlaceSource = place.source ?? "local";

    db.runSync(
      `INSERT OR REPLACE INTO places
        (id, title, description, category, source, date, time, location, imageUrl, latitude, longitude, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        place.id,
        place.title,
        place.description ?? "",
        place.category ?? "Ogólne",
        source,
        place.date ?? "",
        place.time ?? "",
        place.location ?? "",
        place.imageUrl ?? "",
        typeof place.latitude === "number" ? place.latitude : null,
        typeof place.longitude === "number" ? place.longitude : null,
        place.updatedAt ?? nowIso,
      ],
    );

    if (typeof place.isFavorite === "boolean") {
      setFavoriteDb(place.id, place.isFavorite, userId);
    }
  } catch (error) {
    console.error("Błąd podczas zapisywania miejsca w bazie:", error);
  }
}

/**
 * Masowy, bezpieczny zapis listy miejsc w jednej transakcji (tryb offline).
 */
export function upsertPlacesBatch(
  places: Array<Event & { source?: PlaceSource; updatedAt?: string }>,
  sourceOverride?: PlaceSource,
): void {
  if (!places.length) return;

  try {
    db.withTransactionSync(() => {
      const nowIso = new Date().toISOString();
      for (const place of places) {
        const src = sourceOverride ?? place.source ?? "local";
        db.runSync(
          `INSERT OR REPLACE INTO places
            (id, title, description, category, source, date, time, location, imageUrl, latitude, longitude, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            place.id,
            place.title,
            place.description ?? "",
            place.category ?? "Ogólne",
            src,
            place.date ?? "",
            place.time ?? "",
            place.location ?? "",
            place.imageUrl ?? "",
            typeof place.latitude === "number" ? place.latitude : null,
            typeof place.longitude === "number" ? place.longitude : null,
            place.updatedAt ?? nowIso,
          ],
        );
      }
    });
  } catch (error) {
    console.error("Błąd podczas wsadowego zapisu miejsc:", error);
  }
}

/**
 * Zapytanie Bounding Box: zwraca miejsca w zadanym prostokącie współrzędnych geograficznych.
 */
export function getPlacesInBoundingBox(
  box: BoundingBox,
  userId = "default_user",
): PlaceRecord[] {
  try {
    const rows = db.getAllSync(
      `SELECT p.*,
              CASE WHEN f.placeId IS NOT NULL THEN 1 ELSE 0 END AS isFavorite
       FROM places p
       LEFT JOIN favorites f ON f.placeId = p.id AND f.userId = ?
       WHERE p.latitude IS NOT NULL
         AND p.longitude IS NOT NULL
         AND p.latitude BETWEEN ? AND ?
         AND p.longitude BETWEEN ? AND ?;`,
      [userId, box.minLat, box.maxLat, box.minLon, box.maxLon],
    ) as any[];

    return rows.map(mapRowToPlace);
  } catch (error) {
    console.error("Błąd zapytania Bounding Box:", error);
    return [];
  }
}

/**
 * Ustawia lub usuwa miejsce w tabeli `favorites` (trwały zapis offline).
 */
export function setFavoriteDb(
  placeId: string,
  isFavorite: boolean,
  userId = "default_user",
): void {
  try {
    if (isFavorite) {
      db.runSync(
        `INSERT OR IGNORE INTO favorites (userId, placeId, createdAt) VALUES (?, ?, ?);`,
        [userId, placeId, new Date().toISOString()],
      );
    } else {
      db.runSync(`DELETE FROM favorites WHERE userId = ? AND placeId = ?;`, [
        userId,
        placeId,
      ]);
    }
  } catch (error) {
    console.error("Błąd podczas aktualizacji ulubionych:", error);
  }
}

export function toggleFavoriteDb(
  placeId: string,
  currentStatus: boolean,
  userId = "default_user",
): boolean {
  const nextStatus = !currentStatus;
  setFavoriteDb(placeId, nextStatus, userId);
  return nextStatus;
}

export function getFavoritePlaceIds(userId = "default_user"): string[] {
  try {
    const rows = db.getAllSync(
      `SELECT placeId FROM favorites WHERE userId = ? ORDER BY createdAt DESC;`,
      [userId],
    ) as Array<{ placeId: string }>;
    return rows.map((r) => r.placeId);
  } catch (error) {
    console.error("Błąd podczas pobierania ulubionych:", error);
    return [];
  }
}

/**
 * Questy: pobranie i zapis/aktualizacja.
 */
export function getQuests(): QuestItem[] {
  try {
    const rows = db.getAllSync(
      `SELECT * FROM quests ORDER BY xpReward DESC, title ASC;`,
    ) as any[];
    return rows.map((r) => ({
      id: String(r.id),
      placeId: r.placeId ? String(r.placeId) : null,
      title: String(r.title),
      description: String(r.description ?? ""),
      xpReward: Number(r.xpReward ?? 50),
      isCompleted: Boolean(r.isCompleted),
      completedAt: r.completedAt ? String(r.completedAt) : null,
    }));
  } catch (error) {
    console.error("Błąd podczas pobierania questów:", error);
    return [];
  }
}

export function upsertQuest(quest: QuestItem): void {
  try {
    db.runSync(
      `INSERT OR REPLACE INTO quests (id, placeId, title, description, xpReward, isCompleted, completedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [
        quest.id,
        quest.placeId,
        quest.title,
        quest.description,
        quest.xpReward,
        quest.isCompleted ? 1 : 0,
        quest.completedAt,
      ],
    );
  } catch (error) {
    console.error("Błąd podczas zapisu questa:", error);
  }
}

/**
 * XP i poziom: wyliczenie poziomu na podstawie XP (np. co 100 XP nowy poziom).
 */
export function calculateLevelFromXp(xp: number): number {
  const safeXp = Math.max(0, Number.isFinite(xp) ? xp : 0);
  return Math.floor(safeXp / 100) + 1;
}

export function getUserXp(userId = "default_user"): UserXpState {
  try {
    const rows = db.getAllSync(`SELECT * FROM user_xp WHERE userId = ?;`, [
      userId,
    ]) as any[];
    if (rows.length > 0) {
      const r = rows[0];
      const xp = Number(r.xp ?? 0);
      return {
        userId: String(r.userId),
        xp,
        level: Number(r.level ?? calculateLevelFromXp(xp)),
        updatedAt: String(r.updatedAt ?? new Date().toISOString()),
      };
    }

    const initial: UserXpState = {
      userId,
      xp: 0,
      level: 1,
      updatedAt: new Date().toISOString(),
    };
    db.runSync(
      `INSERT OR IGNORE INTO user_xp (userId, xp, level, updatedAt) VALUES (?, ?, ?, ?);`,
      [initial.userId, initial.xp, initial.level, initial.updatedAt],
    );
    return initial;
  } catch (error) {
    console.error("Błąd podczas pobierania XP:", error);
    return { userId, xp: 0, level: 1, updatedAt: new Date().toISOString() };
  }
}

export function addUserXp(
  deltaXp: number,
  userId = "default_user",
): UserXpState {
  const current = getUserXp(userId);
  const nextXp = Math.max(0, current.xp + Math.round(deltaXp));
  const nextLevel = calculateLevelFromXp(nextXp);
  const nowIso = new Date().toISOString();

  try {
    db.runSync(
      `INSERT OR REPLACE INTO user_xp (userId, xp, level, updatedAt) VALUES (?, ?, ?, ?);`,
      [userId, nextXp, nextLevel, nowIso],
    );
  } catch (error) {
    console.error("Błąd podczas aktualizacji XP:", error);
  }

  return { userId, xp: nextXp, level: nextLevel, updatedAt: nowIso };
}

/**
 * Odkrycia: zapis odkrycia miejsca i opcjonalne przyznanie XP.
 */
export function recordDiscovery(
  placeId: string,
  options?: { userId?: string; note?: string; xpReward?: number },
): DiscoveryItem | null {
  const userId = options?.userId ?? "default_user";
  const note = options?.note ?? "";
  const nowIso = new Date().toISOString();
  const id = `disc_${userId}_${placeId}_${Date.now()}`;

  try {
    db.withTransactionSync(() => {
      db.runSync(
        `INSERT INTO discoveries (id, userId, placeId, discoveredAt, note) VALUES (?, ?, ?, ?, ?);`,
        [id, userId, placeId, nowIso, note],
      );
      if (options?.xpReward && options.xpReward > 0) {
        addUserXp(options.xpReward, userId);
      }
    });
    return { id, userId, placeId, discoveredAt: nowIso, note };
  } catch (error) {
    console.error("Błąd podczas zapisu odkrycia:", error);
    return null;
  }
}

export function getDiscoveries(userId = "default_user"): DiscoveryItem[] {
  try {
    const rows = db.getAllSync(
      `SELECT * FROM discoveries WHERE userId = ? ORDER BY discoveredAt DESC;`,
      [userId],
    ) as any[];
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.userId),
      placeId: String(r.placeId),
      discoveredAt: String(r.discoveredAt),
      note: String(r.note ?? ""),
    }));
  } catch (error) {
    console.error("Błąd podczas pobierania odkryć:", error);
    return [];
  }
}

/**
 * Aliasy zgodne z wcześniejszym API repozytorium (getEvents / insertEvent / deleteEvent)
 */
export function getEvents(): PlaceRecord[] {
  return getPlaces();
}

export function insertEvent(event: Event & { isFavorite?: boolean }): void {
  upsertPlace({ ...event, source: "local" });
}

export function deleteEvent(id: string): void {
  try {
    db.runSync(`DELETE FROM places WHERE id = ?;`, [id]);
  } catch (error) {
    console.error("Błąd podczas usuwania rekordu:", error);
  }
}
