import db from './db';
import { EventItem } from '../types/event';


 // Pobiera wszystkie wydarzenia z lokalnej bazy SQLite.
 
export function getEvents(): Event[] {
    try {
        const allRows = db.getAllSync('SELECT * FROM events;') as any[];
        return allRows.map(row => ({
            ...row,
            isFavorite: Boolean(row.isFavorite),
        }));
    } catch (error) {
        console.error('B³¹d podczas pobierania wydarzeñ z bazy:', error);
        return [];
    }
}


 // Zapisuje pojedyncze wydarzenie lub aktualizuje je, jeœli ju¿ istnieje.

export function insertEvent(event: Event & { isFavorite?: boolean }): void {
    try {
        db.runSync(
            `INSERT OR REPLACE INTO events (id, title, description, category, date, time, location, imageUrl, latitude, longitude, isFavorite) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
            [
                event.id,
                event.title,
                event.description || '',
                event.category || '',
                event.date,
                event.time || '',
                event.location || '',
                event.imageUrl || '',
                event.latitude ?? null,
                event.longitude ?? null,
                event.isFavorite ? 1 : 0,
            ]
        );
    } catch (error) {
        console.error('B³¹d podczas zapisywania wydarzenia:', error);
    }
}



// Prze³¹cza status ulubionego dla danego wydarzenia (z True na False i odwrotnie).

export function toggleFavoriteDb(id: string, currentStatus: boolean): void {
    try {
        const newStatus = currentStatus ? 0 : 1;
        db.runSync('UPDATE events SET isFavorite = ? WHERE id = ?;', [newStatus, id]);
    } catch (error) {
        console.error('B³¹d podczas aktualizacji statusu ulubionego:', error);
    }
}

 // Usuwa wydarzenie z bazy danych po jego ID.
 
export function deleteEvent(id: string): void {
    try {
        db.runSync('DELETE FROM events WHERE id = ?;', [id]);
    } catch (error) {
        console.error('B³¹d podczas usuwania wydarzenia:', error);
    }
}