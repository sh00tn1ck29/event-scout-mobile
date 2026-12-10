import * as SQLite from "expo-sqlite";
import * as Crypto from "expo-crypto";
import bcrypt from "bcryptjs";
import type { AuthUser } from "../../domain/entities/cityQuestEntities";
import type { AuthRepository } from "../../domain/repositories/contracts";

const DB_NAME = "cityquest.db";

/**
 * Jawna rejestracja generatora liczb losowych z expo-crypto dla silnika Hermes.
 */
bcrypt.setRandomFallback((len: number) => {
  const bytes = Crypto.getRandomBytes(len);
  return Array.from(bytes);
});

export class HermesAuthRepository implements AuthRepository {
  private db: SQLite.SQLiteDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  async ensureInitialized(): Promise<void> {
    if (this.db) return;
    if (!this.initPromise) {
      this.initPromise = this.initInternal();
    }
    await this.initPromise;
  }

  private async initInternal(): Promise<void> {
    const database = await SQLite.openDatabaseAsync(DB_NAME);
    await database.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        username TEXT NOT NULL UNIQUE,
        email TEXT UNIQUE,
        passwordHash TEXT NOT NULL,
        createdAtIsoUtc TEXT NOT NULL
      );
    `);
    this.db = database;
  }

  async registerUser(
    username: string,
    password: string,
    email?: string,
  ): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
    await this.ensureInitialized();
    if (!this.db) return { ok: false, error: "Brak połączenia z bazą danych." };

    const cleanUsername = username.trim();
    const cleanEmail = email?.trim() ? email.trim().toLowerCase() : null;

    if (cleanUsername.length < 3 || password.length < 6) {
      return {
        ok: false,
        error: "Login musi mieć min. 3 znaki, a hasło min. 6 znaków.",
      };
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);
    const id = `usr_${Date.now()}`;
    const createdAtIsoUtc = new Date().toISOString();

    try {
      await this.db.runAsync(
        `INSERT INTO users (id, username, email, passwordHash, createdAtIsoUtc)
         VALUES (?, ?, ?, ?, ?);`,
        [id, cleanUsername, cleanEmail, passwordHash, createdAtIsoUtc],
      );
      return {
        ok: true,
        user: {
          id,
          username: cleanUsername,
          email: cleanEmail,
          createdAtIsoUtc,
        },
      };
    } catch {
      return {
        ok: false,
        error: "Użytkownik o podanym loginie lub adresie e-mail już istnieje.",
      };
    }
  }

  async loginUser(
    usernameOrEmail: string,
    password: string,
  ): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
    await this.ensureInitialized();
    if (!this.db) return { ok: false, error: "Brak połączenia z bazą danych." };

    const identifier = usernameOrEmail.trim();
    const lowerEmail = identifier.toLowerCase();

    const rows = await this.db.getAllAsync<any>(
      `SELECT id, username, email, passwordHash, createdAtIsoUtc
       FROM users
       WHERE username = ? OR email = ?
       LIMIT 1;`,
      [identifier, lowerEmail],
    );

    if (rows.length === 0) {
      return { ok: false, error: "Nieprawidłowy login lub hasło." };
    }

    const row = rows[0];
    const valid = bcrypt.compareSync(password, String(row.passwordHash));
    if (!valid) {
      return { ok: false, error: "Nieprawidłowy login lub hasło." };
    }

    return {
      ok: true,
      user: {
        id: String(row.id),
        username: String(row.username),
        email: row.email ? String(row.email) : null,
        createdAtIsoUtc: String(row.createdAtIsoUtc),
      },
    };
  }
}
