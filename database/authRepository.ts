import bcrypt from "bcryptjs";
import * as Crypto from "expo-crypto";
import db from "./db";
import { validateCredentials } from "./validation";

// Konfiguracja bezpiecznego źródła losowości z expo-crypto dla bcryptjs
bcrypt.setRandomFallback((len: number) => {
  const bytes = Crypto.getRandomBytes(len);
  return Array.from(bytes);
});

export interface PublicUser {
  id: string;
  username: string;
  email: string | null;
  createdAt: string;
}

export function hashPassword(plainPassword: string): string {
  const salt = bcrypt.genSaltSync(10);
  return bcrypt.hashSync(plainPassword, salt);
}

export function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): boolean {
  if (!plainPassword || !passwordHash) return false;
  try {
    return bcrypt.compareSync(plainPassword, passwordHash);
  } catch {
    return false;
  }
}

export function registerUser(
  username: string,
  password: string,
  email?: string,
): { ok: boolean; user?: PublicUser; error?: string } {
  const errors = validateCredentials(username, password, email);
  if (errors.length > 0) {
    return { ok: false, error: errors.join(" ") };
  }

  const cleanUsername = username.trim();
  const cleanEmail = email?.trim() ? email.trim().toLowerCase() : null;
  const id = `user_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const createdAt = new Date().toISOString();

  try {
    const existing = db.getAllSync(
      `SELECT id FROM users WHERE LOWER(username) = LOWER(?) OR (? IS NOT NULL AND LOWER(email) = ?);`,
      [cleanUsername, cleanEmail, cleanEmail],
    ) as any[];

    if (existing.length > 0) {
      return {
        ok: false,
        error: "Użytkownik o takiej nazwie lub e-mailu już istnieje.",
      };
    }

    const passwordHash = hashPassword(password);

    db.withTransactionSync(() => {
      db.runSync(
        `INSERT INTO users (id, username, email, passwordHash, createdAt) VALUES (?, ?, ?, ?, ?);`,
        [id, cleanUsername, cleanEmail, passwordHash, createdAt],
      );
      db.runSync(
        `INSERT OR IGNORE INTO user_xp (userId, xp, level, updatedAt) VALUES (?, 0, 1, ?);`,
        [id, createdAt],
      );
    });

    return {
      ok: true,
      user: { id, username: cleanUsername, email: cleanEmail, createdAt },
    };
  } catch (error) {
    console.error("Błąd rejestracji użytkownika:", error);
    return { ok: false, error: "Nie udało się zarejestrować użytkownika." };
  }
}

export function loginUser(
  usernameOrEmail: string,
  password: string,
): { ok: boolean; user?: PublicUser; error?: string } {
  const identifier = usernameOrEmail?.trim();
  if (!identifier || !password) {
    return { ok: false, error: "Podaj login/e-mail oraz hasło." };
  }

  try {
    const rows = db.getAllSync(
      `SELECT id, username, email, passwordHash, createdAt
       FROM users
       WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)
       LIMIT 1;`,
      [identifier, identifier.toLowerCase()],
    ) as any[];

    if (rows.length === 0) {
      return { ok: false, error: "Nieprawidłowy login lub hasło." };
    }

    const row = rows[0];
    const valid = verifyPassword(password, String(row.passwordHash ?? ""));
    if (!valid) {
      return { ok: false, error: "Nieprawidłowy login lub hasło." };
    }

    return {
      ok: true,
      user: {
        id: String(row.id),
        username: String(row.username),
        email: row.email ? String(row.email) : null,
        createdAt: String(row.createdAt),
      },
    };
  } catch (error) {
    console.error("Błąd logowania:", error);
    return { ok: false, error: "Wystąpił błąd podczas logowania." };
  }
}
