import * as SQLite from "expo-sqlite";
import type {
  BoundingBox,
  CityPlace,
  Discovery,
  PlaceSource,
  Quest,
  UserXp,
} from "../../domain/entities/cityQuestEntities";
import type {
  PlaceRepository,
  QuestAndXpRepository,
} from "../../domain/repositories/contracts";
import { calculateLevel } from "../../domain/utils/rules";

const DB_NAME = "cityquest.db";

export class SqliteCityQuestStorage
  implements PlaceRepository, QuestAndXpRepository
{
  private db: SQLite.SQLiteDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  /**
   * Asynchroniczna inicjalizacja wewnętrzna bez blokującego top-level await.
   */
  async ensureInitialized(): Promise<void> {
    if (this.db) return;
    if (!this.initPromise) {
      this.initPromise = this.initializeInternal();
    }
    await this.initPromise;
  }

  private async initializeInternal(): Promise<void> {
    const database = await SQLite.openDatabaseAsync(DB_NAME);
    await database.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS places (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT 'Ogólne',
        source TEXT NOT NULL DEFAULT 'local',
        dateIsoUtc TEXT NOT NULL,
        time TEXT NOT NULL DEFAULT '',
        location TEXT NOT NULL DEFAULT '',
        imageUrl TEXT,
        latitude REAL,
        longitude REAL,
        updatedAtIsoUtc TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_places_coords
        ON places(latitude, longitude);
      CREATE INDEX IF NOT EXISTS idx_places_source
        ON places(source);

      CREATE TABLE IF NOT EXISTS favorites (
        userId TEXT NOT NULL DEFAULT 'default_user',
        placeId TEXT NOT NULL,
        createdAtIsoUtc TEXT NOT NULL,
        PRIMARY KEY (userId, placeId),
        FOREIGN KEY (placeId) REFERENCES places(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS quests (
        id TEXT PRIMARY KEY NOT NULL,
        placeId TEXT,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        xpReward INTEGER NOT NULL DEFAULT 50,
        isCompleted INTEGER NOT NULL DEFAULT 0,
        completedAtIsoUtc TEXT,
        FOREIGN KEY (placeId) REFERENCES places(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS discoveries (
        id TEXT PRIMARY KEY NOT NULL,
        userId TEXT NOT NULL DEFAULT 'default_user',
        placeId TEXT NOT NULL,
        discoveredAtIsoUtc TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        FOREIGN KEY (placeId) REFERENCES places(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS user_xp (
        userId TEXT PRIMARY KEY NOT NULL,
        xp INTEGER NOT NULL DEFAULT 0,
        level INTEGER NOT NULL DEFAULT 1,
        updatedAtIsoUtc TEXT NOT NULL
      );
    `);
    this.db = database;
  }

  private getDbOrThrow(): SQLite.SQLiteDatabase {
    if (!this.db) {
      throw new Error("Baza SQLite nie została zainicjalizowana.");
    }
    return this.db;
  }

  async getAllPlaces(userId = "default_user"): Promise<CityPlace[]> {
    await this.ensureInitialized();
    const db = this.getDbOrThrow();
    const rows = await db.getAllAsync<any>(
      `SELECT p.*,
              CASE WHEN f.placeId IS NOT NULL THEN 1 ELSE 0 END AS isFavorite
       FROM places p
       LEFT JOIN favorites f ON f.placeId = p.id AND f.userId = ?
       ORDER BY p.dateIsoUtc ASC, p.title ASC;`,
      [userId],
    );
    return rows.map(this.mapRowToPlace);
  }

  async getPlacesInBoundingBox(
    box: BoundingBox,
    userId = "default_user",
  ): Promise<CityPlace[]> {
    await this.ensureInitialized();
    const db = this.getDbOrThrow();
    const rows = await db.getAllAsync<any>(
      `SELECT p.*,
              CASE WHEN f.placeId IS NOT NULL THEN 1 ELSE 0 END AS isFavorite
       FROM places p
       LEFT JOIN favorites f ON f.placeId = p.id AND f.userId = ?
       WHERE p.latitude IS NOT NULL
         AND p.longitude IS NOT NULL
         AND p.latitude BETWEEN ? AND ?
         AND p.longitude BETWEEN ? AND ?
       ORDER BY p.title ASC;`,
      [userId, box.minLat, box.maxLat, box.minLon, box.maxLon],
    );
    return rows.map(this.mapRowToPlace);
  }

  async upsertPlacesBatch(places: CityPlace[]): Promise<void> {
    await this.ensureInitialized();
    const db = this.getDbOrThrow();
    if (places.length === 0) return;

    await db.withExclusiveTransactionAsync(async (tx) => {
      for (const p of places) {
        await tx.runAsync(
          `INSERT INTO places (
            id, title, description, category, source, dateIsoUtc, time,
            location, imageUrl, latitude, longitude, updatedAtIsoUtc
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            title = excluded.title,
            description = excluded.description,
            category = excluded.category,
            source = excluded.source,
            dateIsoUtc = excluded.dateIsoUtc,
            time = excluded.time,
            location = excluded.location,
            imageUrl = COALESCE(excluded.imageUrl, places.imageUrl),
            latitude = COALESCE(excluded.latitude, places.latitude),
            longitude = COALESCE(excluded.longitude, places.longitude),
            updatedAtIsoUtc = excluded.updatedAtIsoUtc;`,
          [
            p.id,
            p.title,
            p.description ?? "",
            p.category ?? "Ogólne",
            p.source ?? "local",
            p.dateIsoUtc,
            p.time ?? "",
            p.location ?? "",
            p.imageUrl ?? null,
            p.latitude ?? null,
            p.longitude ?? null,
            p.updatedAtIsoUtc,
          ],
        );
      }
    });
  }

  async setFavorite(
    placeId: string,
    isFavorite: boolean,
    userId = "default_user",
  ): Promise<void> {
    await this.ensureInitialized();
    const db = this.getDbOrThrow();
    if (isFavorite) {
      await db.runAsync(
        `INSERT OR IGNORE INTO favorites (userId, placeId, createdAtIsoUtc)
         VALUES (?, ?, ?);`,
        [userId, placeId, new Date().toISOString()],
      );
    } else {
      await db.runAsync(
        `DELETE FROM favorites WHERE userId = ? AND placeId = ?;`,
        [userId, placeId],
      );
    }
  }

  async getQuests(): Promise<Quest[]> {
    await this.ensureInitialized();
    const db = this.getDbOrThrow();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM quests ORDER BY xpReward DESC, title ASC;`,
    );
    return rows.map((r) => ({
      id: String(r.id),
      placeId: r.placeId ? String(r.placeId) : null,
      title: String(r.title),
      description: String(r.description ?? ""),
      xpReward: Number(r.xpReward ?? 50),
      isCompleted: Boolean(r.isCompleted),
      completedAtIsoUtc: r.completedAtIsoUtc
        ? String(r.completedAtIsoUtc)
        : null,
    }));
  }

  async upsertQuest(quest: Quest): Promise<void> {
    await this.ensureInitialized();
    const db = this.getDbOrThrow();
    await db.runAsync(
      `INSERT INTO quests (id, placeId, title, description, xpReward, isCompleted, completedAtIsoUtc)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         placeId = excluded.placeId,
         title = excluded.title,
         description = excluded.description,
         xpReward = excluded.xpReward,
         isCompleted = excluded.isCompleted,
         completedAtIsoUtc = excluded.completedAtIsoUtc;`,
      [
        quest.id,
        quest.placeId,
        quest.title,
        quest.description,
        quest.xpReward,
        quest.isCompleted ? 1 : 0,
        quest.completedAtIsoUtc,
      ],
    );
  }

  async completeQuestTransaction(params: {
    questId: string;
    userId: string;
    discoveredAtIsoUtc: string;
    distanceMeters: number;
  }): Promise<{ xpState: UserXp; discovery: Discovery | null }> {
    await this.ensureInitialized();
    const db = this.getDbOrThrow();
    let resultDiscovery: Discovery | null = null;
    let finalXp: UserXp = {
      userId: params.userId,
      xp: 0,
      level: 1,
      updatedAtIsoUtc: params.discoveredAtIsoUtc,
    };

    await db.withExclusiveTransactionAsync(async (tx) => {
      const questRows = await tx.getAllAsync<any>(
        `SELECT * FROM quests WHERE id = ? LIMIT 1;`,
        [params.questId],
      );
      if (questRows.length === 0) {
        throw new Error("Quest nie istnieje.");
      }
      const q = questRows[0];
      const reward = Number(q.xpReward ?? 50);

      await tx.runAsync(
        `UPDATE quests SET isCompleted = 1, completedAtIsoUtc = ? WHERE id = ?;`,
        [params.discoveredAtIsoUtc, params.questId],
      );

      if (q.placeId) {
        const disc: Discovery = {
          id: `disc_${params.userId}_${q.placeId}_${Date.now()}`,
          userId: params.userId,
          placeId: String(q.placeId),
          discoveredAtIsoUtc: params.discoveredAtIsoUtc,
          note: `Odblokowano w zasięgu (${params.distanceMeters} m)`,
        };
        await tx.runAsync(
          `INSERT INTO discoveries (id, userId, placeId, discoveredAtIsoUtc, note)
           VALUES (?, ?, ?, ?, ?);`,
          [
            disc.id,
            disc.userId,
            disc.placeId,
            disc.discoveredAtIsoUtc,
            disc.note,
          ],
        );
        resultDiscovery = disc;
      }

      const xpRows = await tx.getAllAsync<any>(
        `SELECT * FROM user_xp WHERE userId = ? LIMIT 1;`,
        [params.userId],
      );
      const currentXp = xpRows.length > 0 ? Number(xpRows[0].xp ?? 0) : 0;
      const nextXp = currentXp + reward;
      const nextLevel = calculateLevel(nextXp);

      await tx.runAsync(
        `INSERT INTO user_xp (userId, xp, level, updatedAtIsoUtc)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(userId) DO UPDATE SET
           xp = excluded.xp,
           level = excluded.level,
           updatedAtIsoUtc = excluded.updatedAtIsoUtc;`,
        [params.userId, nextXp, nextLevel, params.discoveredAtIsoUtc],
      );

      finalXp = {
        userId: params.userId,
        xp: nextXp,
        level: nextLevel,
        updatedAtIsoUtc: params.discoveredAtIsoUtc,
      };
    });

    return { xpState: finalXp, discovery: resultDiscovery };
  }

  async getUserXp(userId = "default_user"): Promise<UserXp> {
    await this.ensureInitialized();
    const db = this.getDbOrThrow();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM user_xp WHERE userId = ? LIMIT 1;`,
      [userId],
    );
    if (rows.length === 0) {
      return {
        userId,
        xp: 0,
        level: 1,
        updatedAtIsoUtc: new Date(0).toISOString(),
      };
    }
    const r = rows[0];
    return {
      userId: String(r.userId),
      xp: Number(r.xp ?? 0),
      level: Number(r.level ?? 1),
      updatedAtIsoUtc: String(r.updatedAtIsoUtc),
    };
  }

  async getDiscoveries(userId = "default_user"): Promise<Discovery[]> {
    await this.ensureInitialized();
    const db = this.getDbOrThrow();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM discoveries WHERE userId = ? ORDER BY discoveredAtIsoUtc DESC;`,
      [userId],
    );
    return rows.map((r) => ({
      id: String(r.id),
      userId: String(r.userId),
      placeId: String(r.placeId),
      discoveredAtIsoUtc: String(r.discoveredAtIsoUtc),
      note: String(r.note ?? ""),
    }));
  }

  private mapRowToPlace = (r: any): CityPlace => ({
    id: String(r.id),
    title: String(r.title),
    description: String(r.description ?? ""),
    category: String(r.category ?? "Ogólne"),
    source: (r.source as PlaceSource) ?? "local",
    dateIsoUtc: String(r.dateIsoUtc),
    time: String(r.time ?? ""),
    location: String(r.location ?? ""),
    imageUrl: r.imageUrl ?? undefined,
    latitude: typeof r.latitude === "number" ? r.latitude : undefined,
    longitude: typeof r.longitude === "number" ? r.longitude : undefined,
    updatedAtIsoUtc: String(r.updatedAtIsoUtc),
    isFavorite: Boolean(r.isFavorite),
  });
}
