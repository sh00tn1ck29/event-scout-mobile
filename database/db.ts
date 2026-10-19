import * as SQLite from 'expo-sqlite';

// Otwarcie bazy danych SQLite
const db = SQLite.openDatabaseSync('eventscout.db');


 // Inicjalizacja bazy danych – tworzy tabelê events, jeœli jeszcze nie istnieje.
export function initDatabase(): void {
    try {
        db.execSync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        category TEXT,
        date TEXT NOT NULL,
        time TEXT,
        location TEXT,
        imageUrl TEXT,
        latitude REAL,
        longitude REAL,
        isFavorite INTEGER DEFAULT 0
      );
    `);
        console.log('Baza danych SQLite zosta³a pomyœlnie zainicjalizowana.');
    } catch (error) {
        console.error('B³¹d podczas inicjalizacji bazy danych:', error);
    }
}

export default db;