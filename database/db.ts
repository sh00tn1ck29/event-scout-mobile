import * as SQLite from "expo-sqlite";

const db = SQLite.openDatabaseSync("eventscout.db");

export function initDatabase(): void {
  try {
    db.execSync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      -- 1. Miejsca (wydarzenia / punkty / dane Gdańska, ZTM, TRISTAR)
      CREATE TABLE IF NOT EXISTS places (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        description TEXT DEFAULT '',
        category TEXT DEFAULT 'Ogólne',
        source TEXT DEFAULT 'local',
        date TEXT DEFAULT '',
        time TEXT DEFAULT '',
        location TEXT DEFAULT '',
        latitude REAL,
        longitude REAL,
        imageUrl TEXT DEFAULT '',
        updatedAt TEXT NOT NULL
      );

      -- 2. Questy
      CREATE TABLE IF NOT EXISTS quests (
        id TEXT PRIMARY KEY NOT NULL,
        placeId TEXT,
        title TEXT NOT NULL,
        description TEXT DEFAULT '',
        xpReward INTEGER DEFAULT 50,
        isCompleted INTEGER DEFAULT 0,
        completedAt TEXT
      );

      -- 3. Odkrycia (odwiedzone / odblokowane miejsca lub questy)
      CREATE TABLE IF NOT EXISTS discoveries (
        id TEXT PRIMARY KEY NOT NULL,
        userId TEXT NOT NULL,
        placeId TEXT NOT NULL,
        discoveredAt TEXT NOT NULL,
        note TEXT DEFAULT ''
      );

      -- 4. XP i poziom użytkownika
      CREATE TABLE IF NOT EXISTS user_xp (
        userId TEXT PRIMARY KEY NOT NULL,
        xp INTEGER DEFAULT 0,
        level INTEGER DEFAULT 1,
        updatedAt TEXT NOT NULL
      );

      -- 5. Ulubione (trwały zapis offline)
      CREATE TABLE IF NOT EXISTS favorites (
        userId TEXT NOT NULL,
        placeId TEXT NOT NULL,
        createdAt TEXT NOT NULL,
        PRIMARY KEY (userId, placeId)
      );

      -- 6. Użytkownicy (hasła haszowane, nigdy jawne!)
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE,
        passwordHash TEXT NOT NULL,
        createdAt TEXT NOT NULL
      );

      -- Indeksy przyspieszające zapytania i Bounding Box
      CREATE INDEX IF NOT EXISTS idx_places_coords ON places (latitude, longitude);
      CREATE INDEX IF NOT EXISTS idx_places_category ON places (category);
      CREATE INDEX IF NOT EXISTS idx_places_source ON places (source);
      CREATE INDEX IF NOT EXISTS idx_discoveries_user ON discoveries (userId);
      CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites (userId);
    `);

    console.log(
      "Baza SQLite (WAL, tabele, indeksy) zainicjalizowana poprawnie.",
    );
  } catch (error) {
    console.error("Błąd podczas inicjalizacji bazy danych:", error);
  }
}

export default db;
