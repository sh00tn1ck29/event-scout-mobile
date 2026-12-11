import * as SQLite from 'expo-sqlite';
import type { Event } from '../../domain/entities/Event';
import type { IScoutRepository } from '../../domain/repositories/IScoutRepository';
import { validateEvent } from '../../domain/rules/validateEvent';

// Inna nazwa niż w starej gałęzi feature/database (tam tabela places miała inne kolumny).
const DB_NAME = 'event-scout-v1.db';

/** Wiersz tabeli `places` po złączeniu z `discoveries`. */
interface PlaceRow {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  xp: number;
  quest: string;
  imageUrl: string | null;
  isDiscovered: number;
}

/**
 * Trwałe repozytorium na SQLite (expo-sqlite, działa w Expo Go).
 *
 * Tabele:
 * - places      — katalog miejsc (wypełniany danymi startowymi przy pierwszym uruchomieniu),
 * - favorites   — ulubione użytkownika,
 * - discoveries — odkryte miejsca (data i odległość w chwili odkrycia).
 *
 * Zdjęcia z `require()` nie są zapisywane w bazie — to numery zasobów bundlera,
 * więc dołączamy je w pamięci na podstawie danych startowych.
 */
export class SqliteScoutRepository implements IScoutRepository {
  private db: SQLite.SQLiteDatabase | null = null;
  private initPromise: Promise<SQLite.SQLiteDatabase> | null = null;
  private readonly media: Map<string, Pick<Event, 'imageAsset' | 'imageCredit'>>;

  constructor(private readonly seed: Event[]) {
    this.media = new Map(seed.map((event) => [event.id, { imageAsset: event.imageAsset, imageCredit: event.imageCredit }]));
  }

  /** Otwiera bazę raz, nawet przy równoległych wywołaniach. */
  private database(): Promise<SQLite.SQLiteDatabase> {
    if (this.db) return Promise.resolve(this.db);
    if (!this.initPromise) {
      this.initPromise = this.initialize().catch((error) => {
        this.initPromise = null; // pozwala ponowić po błędzie
        throw error;
      });
    }
    return this.initPromise;
  }

  private async initialize(): Promise<SQLite.SQLiteDatabase> {
    const db = await SQLite.openDatabaseAsync(DB_NAME);
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS places (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL,
        location TEXT NOT NULL DEFAULT '',
        latitude REAL,
        longitude REAL,
        xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
        quest TEXT NOT NULL DEFAULT '',
        imageUrl TEXT
      );

      CREATE TABLE IF NOT EXISTS favorites (
        eventId TEXT PRIMARY KEY NOT NULL REFERENCES places(id) ON DELETE CASCADE,
        createdAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS discoveries (
        eventId TEXT PRIMARY KEY NOT NULL REFERENCES places(id) ON DELETE CASCADE,
        discoveredAt TEXT NOT NULL,
        distanceMeters REAL NOT NULL
      );
    `);
    await this.seedPlaces(db);
    this.db = db;
    return db;
  }

  /**
   * Wstawia/aktualizuje katalog miejsc z danych startowych.
   * Zapytania są parametryzowane (?), więc dane nie są doklejane do SQL.
   * Nie rusza ulubionych ani odkryć użytkownika.
   */
  private async seedPlaces(db: SQLite.SQLiteDatabase) {
    const valid = this.seed.filter((event) => {
      const errors = validateEvent(event);
      if (errors.length > 0) console.warn(`Pominięto miejsce "${event.id}":`, errors.join(' '));
      return errors.length === 0;
    });

    await db.withTransactionAsync(async () => {
      for (const e of valid) {
        await db.runAsync(
          `INSERT INTO places (id, title, description, category, location, latitude, longitude, xp, quest, imageUrl)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title = excluded.title, description = excluded.description, category = excluded.category,
             location = excluded.location, latitude = excluded.latitude, longitude = excluded.longitude,
             xp = excluded.xp, quest = excluded.quest, imageUrl = excluded.imageUrl`,
          [e.id, e.title, e.description, e.category, e.location, e.latitude ?? null, e.longitude ?? null, e.xp, e.quest, e.imageUrl ?? null],
        );
      }
    });
  }

  async getEvents(): Promise<Event[]> {
    const db = await this.database();
    const rows = await db.getAllAsync<PlaceRow>(`
      SELECT p.*, CASE WHEN d.eventId IS NULL THEN 0 ELSE 1 END AS isDiscovered
      FROM places p
      LEFT JOIN discoveries d ON d.eventId = p.id
      ORDER BY p.title COLLATE NOCASE
    `);
    return rows.map((row) => this.toEvent(row));
  }

  async getFavoriteIds(): Promise<string[]> {
    const db = await this.database();
    const rows = await db.getAllAsync<{ eventId: string }>('SELECT eventId FROM favorites ORDER BY createdAt');
    return rows.map((row) => row.eventId);
  }

  async setFavorite(eventId: string, isFavorite: boolean): Promise<void> {
    const db = await this.database();
    if (isFavorite) {
      await db.runAsync('INSERT OR IGNORE INTO favorites (eventId, createdAt) VALUES (?, ?)', [eventId, new Date().toISOString()]);
    } else {
      await db.runAsync('DELETE FROM favorites WHERE eventId = ?', [eventId]);
    }
  }

  async markDiscovered(eventId: string, discoveredAtIso: string, distanceMeters: number): Promise<void> {
    const db = await this.database();
    await db.runAsync(
      'INSERT OR IGNORE INTO discoveries (eventId, discoveredAt, distanceMeters) VALUES (?, ?, ?)',
      [eventId, discoveredAtIso, distanceMeters],
    );
  }

  /** Mapowanie wiersza bazy na encję domenową (null → undefined, 0/1 → boolean). */
  private toEvent(row: PlaceRow): Event {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      location: row.location,
      latitude: row.latitude ?? undefined,
      longitude: row.longitude ?? undefined,
      xp: row.xp,
      quest: row.quest,
      imageUrl: row.imageUrl ?? undefined,
      isDiscovered: row.isDiscovered === 1,
      ...this.media.get(row.id),
    };
  }
}
