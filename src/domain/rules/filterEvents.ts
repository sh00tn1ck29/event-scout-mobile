import type { Event } from '../entities/Event';

/** Wartość filtra kategorii, która pokazuje wszystkie miejsca. */
export const ALL_CATEGORIES = 'Wszystkie';

export interface EventFilter {
  query: string;
  category: string;
}

/** Unikalne kategorie w kolejności pierwszego wystąpienia. */
export function getCategories(events: Event[]): string[] {
  return [...new Set(events.map((event) => event.category))];
}

/**
 * Filtruje miejsca po kategorii i frazie.
 * Fraza jest szukana w tytule, opisie, kategorii i adresie, bez rozróżniania wielkości liter.
 */
export function filterEvents<T extends Event>(events: T[], filter: EventFilter): T[] {
  const query = filter.query.trim().toLocaleLowerCase('pl-PL');

  return events.filter((event) => {
    const matchesCategory = filter.category === ALL_CATEGORIES || event.category === filter.category;
    const matchesQuery =
      query.length === 0 ||
      [event.title, event.description, event.category, event.location].some((value) =>
        value.toLocaleLowerCase('pl-PL').includes(query),
      );
    return matchesCategory && matchesQuery;
  });
}
