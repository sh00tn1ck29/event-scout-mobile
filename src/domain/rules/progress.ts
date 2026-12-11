import type { Event } from '../entities/Event';

export const XP_PER_LEVEL = 100;

/** Suma XP ze wszystkich odkrytych miejsc. */
export function calculateTotalXp(events: Event[]): number {
  return events.reduce((sum, event) => sum + (event.isDiscovered ? event.xp : 0), 0);
}

/** Poziom gracza: 0–99 XP to poziom 1, 100–199 XP poziom 2 itd. */
export function calculateLevel(xp: number): number {
  const safeXp = Math.max(0, Number.isFinite(xp) ? xp : 0);
  return Math.floor(safeXp / XP_PER_LEVEL) + 1;
}
