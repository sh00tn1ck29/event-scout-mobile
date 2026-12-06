# Stan aplikacji

`useScoutStore.ts` łączy Zustand z adapterem danych. Obecny
`PreviewScoutRepository` jest wyłącznie pamięciowy: restart aplikacji
usuwa ulubione. Nie udaje trwałego zapisu SQLite.

## Podłączenie repozytorium Natalii

Zaimplementuj kontrakt `IScoutRepository` i zastąp instancję adaptera
w `useScoutStore.ts`. Metody:

- `getEvents()` zwraca miejsca wraz z aktualnymi odkryciami i XP.
- `getFavoriteIds()` odczytuje identyfikatory ulubionych z bazy.
- `setFavorite(id, value)` zapisuje konkretną wartość; Promise kończy się
  dopiero po zakończeniu zapisu. Błąd musi odrzucić Promise, aby uruchomić rollback.

Stan inicjalizuje się wspólnie dla wszystkich ekranów. Nie wykonuj ponownej
hydratacji ulubionych podczas trwających zapisów. Na jedno miejsce przypada
najwyżej jeden zapis w toku; różne miejsca mogą zapisywać się równocześnie.
Rollback dotyczy tylko zmienianego miejsca.

`npm run test:store` uruchamia testy regresji stanu przez Node 24 (bez Expo).
To testy magazynu UI; nie zastępują wymaganych testów domeny w Jest,
mocków i fałszywego zegara przygotowywanych przez Mateusza.

Stan odkryć i suma XP są obecnie odczytywane z danych podglądu. Naliczanie XP
i odkrywanie questów wymagają docelowych przypadków użycia oraz GPS.
