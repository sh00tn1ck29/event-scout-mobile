import { EventItem } from '../types/event';

/**
 * Waliduje dane wydarzenia przed zapisem do bazy.
 * Zwraca tablicê b³êdów. Jeœli tablica jest pusta, dane s¹ poprawne.
 */
export function validateEventData(event: Partial<EventItem>): string[] {
    const errors: string[] = [];

    // Sprawdzenie tytu³u
    if (!event.title || event.title.trim() === '') {
        errors.push('Tytu³ wydarzenia jest wymagany.');
    }

    // Sprawdzenie daty
    if (!event.date || event.date.trim() === '') {
        errors.push('Data wydarzenia jest wymagana.');
    }

    // Sprawdzenie lokalizacji
    if (!event.location || event.location.trim() === '') {
        errors.push('Lokalizacja wydarzenia jest wymagana.');
    }

    return errors;
}