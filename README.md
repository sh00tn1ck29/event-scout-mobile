# Event Scout

Aplikacja do odkrywania miejsc w Gdańsku: lista i mapa miejsc, ulubione,
questy odblokowywane po podejściu na 25 m (GPS) i punkty XP.
React Native + Expo (SDK 58, Expo Go), TypeScript, Zustand, expo-sqlite.

## Uruchomienie

```bash
npm install
npx expo start        # zeskanuj QR w Expo Go
npm test              # testy domeny, use case'ów i store'a
npm run typecheck     # kontrola typów
npm run pack -- etap2 # ZIP do oddania na Moodle (bez node_modules/.expo/.git)
```

Zrzuty ekranu z telefonu wrzuć do folderu `screenshots/` przed `npm run pack` — skrypt dołączy je do archiwum.

## Warstwy (Clean Architecture)

```
src/domain/            ← czysty TypeScript, zero React/Expo/SQLite
  entities/Event.ts        encja miejsca, GeoCoordinates
  repositories/            IScoutRepository — kontrakt warstwy danych
  rules/                   geo (haversine, promień 25 m), filterEvents,
                           progress (XP, poziom), validateEvent
src/use-cases/         ← logika aplikacji, zna tylko domenę
  LoadScoutDataUseCase, ToggleFavoriteUseCase, DiscoverEventUseCase
src/infrastructure/    ← implementacje kontraktów
  storage/SqliteScoutRepository.ts   SQLite: places, favorites, discoveries
  storage/PreviewScoutRepository.ts  w pamięci (testy / podgląd)
src/di/container.ts    ← jedyne miejsce wyboru implementacji
src/store/             ← Zustand: stan UI, woła wyłącznie use case'y
app/, components/, hooks/, context/   ← prezentacja (ekrany, komponenty, GPS)
data/seedPlaces.ts     ← dane startowe katalogu miejsc
```

Zależności idą tylko do środka: prezentacja → store → use case → domena ← infrastruktura.

## Przepływ danych — przykład „Odkryj quest”

1. `app/event/[id].tsx` — użytkownik naciska przycisk; ekran bierze pozycję z `useLocation()`.
2. `scoutStore.discover(id, coords)` — store znajduje encję i woła use case.
3. `DiscoverEventUseCase.execute(event, coords)` — liczy odległość (`domain/rules/geo.ts`),
   odrzuca, jeśli > 25 m, już odkryte lub brak współrzędnych.
4. `IScoutRepository.markDiscovered(...)` — kontrakt z domeny.
5. `SqliteScoutRepository` — `INSERT OR IGNORE INTO discoveries ...` (parametry `?`).
6. Wynik wraca do store'a → `isDiscovered = true` → ekran Postęp przelicza XP (`calculateTotalXp`).

Ten sam schemat ma wczytywanie danych (`LoadScoutDataUseCase` → `getEvents` + `getFavoriteIds`)
i ulubione (`ToggleFavoriteUseCase` → `setFavorite`, z optymistyczną zmianą i rollbackiem w store).

## Ściąga na live coding

| Zadanie | Gdzie zmienić |
|---|---|
| Nowe pole w encji (np. `openingHours`) | `Event.ts` → kolumna w `CREATE TABLE` + `INSERT` + `toEvent()` w `SqliteScoutRepository` → `seedPlaces.ts` → wyświetlenie w `app/event/[id].tsx` |
| Zmiana filtrowania | `src/domain/rules/filterEvents.ts` (+ test w `tests/domain.test.ts`) |
| Zmiana promienia odkrycia | `DISCOVERY_RADIUS_METERS` w `domain/rules/geo.ts` |
| Nowa reguła walidacji | `domain/rules/validateEvent.ts` |
| Inne źródło danych (API) | nowa klasa implementująca `IScoutRepository` + podmiana w `src/di/container.ts` |

Po zmianie kolumn w SQLite stara baza na telefonie ich nie ma — odinstaluj dane Expo Go
lub dopisz migrację `ALTER TABLE`.

## Uwagi

- Mapa (Leaflet w WebView) wymaga internetu; offline pokazuje komunikat, reszta aplikacji działa.
- `eas.json` służy do budowania APK (opcjonalnie); oddawane etapy uruchamiamy w Expo Go.
