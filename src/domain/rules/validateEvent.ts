import type { Event } from '../entities/Event';

/**
 * Sprawdza, czy miejsce nadaje się do zapisu w bazie.
 * Zwraca listę błędów — pusta lista oznacza poprawne dane.
 */
export function validateEvent(event: Event): string[] {
  const errors: string[] = [];

  if (!event.id.trim()) errors.push('Brak identyfikatora miejsca.');
  if (!event.title.trim()) errors.push('Tytuł nie może być pusty.');
  if (event.title.length > 120) errors.push('Tytuł może mieć najwyżej 120 znaków.');
  if (!event.category.trim()) errors.push('Kategoria nie może być pusta.');
  if (!Number.isInteger(event.xp) || event.xp < 0) errors.push('XP musi być nieujemną liczbą całkowitą.');

  const hasLat = typeof event.latitude === 'number';
  const hasLon = typeof event.longitude === 'number';
  if (hasLat !== hasLon) errors.push('Podaj obie współrzędne albo żadnej.');
  if (hasLat && (event.latitude! < -90 || event.latitude! > 90)) errors.push('Szerokość geograficzna poza zakresem.');
  if (hasLon && (event.longitude! < -180 || event.longitude! > 180)) errors.push('Długość geograficzna poza zakresem.');

  return errors;
}
