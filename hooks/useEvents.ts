import { useEffect, useState, useCallback } from 'react';
import type { Event } from '../types/event';
import { getEvents, toggleFavoriteDb } from '../database/eventRepository';

// Rozszerzamy interfejs Event o opcjonalne pole isFavorite do obsługi ulubionych w bazie
export interface EventItemWithFavorite extends Event {
    isFavorite?: boolean;
}

interface EventsState {
    events: EventItemWithFavorite[];
    isLoading: boolean;
    error: string | null;
    refetchEvents: () => void;
    toggleFavorite: (id: string) => void;
}

export function useEvents(): EventsState {
    const [events, setEvents] = useState<EventItemWithFavorite[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Funkcja ładująca wydarzenia z bazy SQLite
    const loadEventsFromDb = useCallback(() => {
        setIsLoading(true);
        setError(null);
        try {
            const data = getEvents() as EventItemWithFavorite[];
            setEvents(data);
        } catch (cause) {
            setError('Nie udało się wczytać wydarzeń z bazy lokalnej.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadEventsFromDb();
    }, [loadEventsFromDb]);

    // Funkcja do zarządzania ulubionymi (aktualizuje stan i bazę)
    const toggleFavorite = (id: string) => {
        setEvents(prevEvents =>
            prevEvents.map(event => {
                if (event.id === id) {
                    const currentStatus = Boolean(event.isFavorite);
                    const newStatus = !currentStatus;
                    toggleFavoriteDb(id, currentStatus);
                    return { ...event, isFavorite: newStatus };
                }
                return event;
            })
        );
    };

    return {
        events,
        isLoading,
        error,
        refetchEvents: loadEventsFromDb,
        toggleFavorite
    };
}