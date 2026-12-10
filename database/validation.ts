import type { Event } from "../types/event";

/**
 * Bezpiecznie parsuje datę (np. ISO, YYYY-MM-DD, DD.MM.YYYY).
 * Zwraca obiekt Date lub null, gdy data jest nieprawidłowa.
 */
export function parseSafeDate(value?: string | null): Date | null {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  // Obsługa formatu DD.MM.YYYY lub DD-MM-YYYY
  const plMatch =
    /^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(
      trimmed,
    );
  if (plMatch) {
    const day = Number(plMatch[1]);
    const month = Number(plMatch[2]) - 1;
    const year = Number(plMatch[3]);
    const hour = plMatch[4] ? Number(plMatch[4]) : 0;
    const minute = plMatch[5] ? Number(plMatch[5]) : 0;
    const date = new Date(year, month, day, hour, minute, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Normalizuje datę do bezpiecznego ciągu ISO (lub zwraca wartość zapasową).
 */
export function normalizeDateString(
  value?: string | null,
  fallbackIso = new Date().toISOString(),
): string {
  const parsed = parseSafeDate(value);
  return parsed ? parsed.toISOString() : fallbackIso;
}

/**
 * Uzupełnia brakujące pola i pilnuje poprawnych typów dla obiektu Event/Place.
 */
export function sanitizeEventOrPlace(raw: Partial<Event>): Event {
  const safeTitle =
    typeof raw.title === "string" && raw.title.trim().length > 0
      ? raw.title.trim()
      : "Wydarzenie bez nazwy";

  const safeLocation =
    typeof raw.location === "string" && raw.location.trim().length > 0
      ? raw.location.trim()
      : "Gdańsk";

  const safeCategory =
    typeof raw.category === "string" && raw.category.trim().length > 0
      ? raw.category.trim()
      : "Ogólne";

  const parsedDate = parseSafeDate(raw.date);
  const safeDate = parsedDate
    ? parsedDate.toISOString()
    : new Date().toISOString();

  const safeTime =
    typeof raw.time === "string" && raw.time.trim().length > 0
      ? raw.time.trim()
      : parsedDate
        ? parsedDate.toTimeString().slice(0, 5)
        : "00:00";

  const lat =
    typeof raw.latitude === "number" &&
    Number.isFinite(raw.latitude) &&
    Math.abs(raw.latitude) <= 90
      ? raw.latitude
      : undefined;

  const lon =
    typeof raw.longitude === "number" &&
    Number.isFinite(raw.longitude) &&
    Math.abs(raw.longitude) <= 180
      ? raw.longitude
      : undefined;

  return {
    id:
      raw.id && String(raw.id).trim().length > 0
        ? String(raw.id).trim()
        : `evt_${Date.now()}`,
    title: safeTitle,
    description:
      typeof raw.description === "string" ? raw.description.trim() : "",
    category: safeCategory,
    date: safeDate,
    time: safeTime,
    location: safeLocation,
    imageUrl:
      typeof raw.imageUrl === "string" && raw.imageUrl.trim().length > 0
        ? raw.imageUrl.trim()
        : undefined,
    latitude: lat,
    longitude: lon,
  };
}

/**
 * Walidacja formularza dodawania/edycji wydarzenia.
 */
export function validateEventData(event: Partial<Event>): string[] {
  const errors: string[] = [];

  if (!event.title || event.title.trim().length < 2) {
    errors.push("Tytuł wydarzenia jest wymagany (min. 2 znaki).");
  }

  if (!parseSafeDate(event.date)) {
    errors.push("Podaj poprawną datę wydarzenia.");
  }

  if (!event.location || event.location.trim().length < 2) {
    errors.push("Lokalizacja wydarzenia jest wymagana.");
  }

  return errors;
}

/**
 * Walidacja danych rejestracji/logowania.
 */
export function validateCredentials(
  username: string,
  password: string,
  email?: string,
): string[] {
  const errors: string[] = [];

  if (!username || username.trim().length < 3) {
    errors.push("Nazwa użytkownika musi mieć co najmniej 3 znaki.");
  }

  if (!password || password.length < 6) {
    errors.push("Hasło musi mieć co najmniej 6 znaków.");
  }

  if (
    email &&
    email.trim().length > 0 &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    errors.push("Podaj poprawny adres e-mail.");
  }

  return errors;
}
