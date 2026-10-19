import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { FavoritesProvider } from '../context/FavoritesContext';
import { initDatabase } from '../database/db';
import { seedDatabaseIfEmpty } from '../database/initData';

export default function RootLayout() {
    useEffect(() => {
        // 1. Inicjalizacja tabeli w SQLite przy starcie aplikacji
        initDatabase();

        // 2. Wgranie danych pocz¹tkowych (offline-first)
        seedDatabaseIfEmpty();
    }, []);

    return (
        <FavoritesProvider>
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="event/[id]" />
            </Stack>
        </FavoritesProvider>
    );
}