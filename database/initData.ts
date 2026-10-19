import { getEvents, insertEvent } from './eventRepository';
import { MOCK_EVENTS } from '../data/mockEvents'; // Pobieramy mocki przygotowane w projekcie


// Sprawdza, czy baza jest pusta. Jeœli tak, wstawia do niej pocz¹tkowe dane z mocków.

export function seedDatabaseIfEmpty(): void {
    try {
        const existingEvents = getEvents();

        if (existingEvents.length === 0) {
            console.log('Baza danych jest pusta. Wgrywam dane pocz¹tkowe (mocki)...');

            for (const event of MOCK_EVENTS) {
                insertEvent({
                    id: String(event.id),
                    title: event.title,
                    description: event.description,
                    date: event.date,
                    location: event.location,
                    category: event.category,
                    imageUri: event.imageUri,
                    isFavorite: event.isFavorite || false,
                });
            }

            console.log('Pomyœlnie wgrano dane pocz¹tkowe do SQLite!');
        } else {
            console.log('Baza danych zawiera ju¿ dane. Pomijam seedowanie.');
        }
    } catch (error) {
        console.error('B³¹d podczas wstêpnego zasilania bazy danych:', error);
    }
}