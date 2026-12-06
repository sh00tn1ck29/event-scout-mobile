# Podłączenie radaru

`PlaceRadar` jest w szczegółach miejsca. Domyślnie pokazuje brak lokalizacji.
Przycisk podglądu uruchamia lokalną symulację: 250, 50, 25 i 10 metrów,
odmowę uprawnień, wyłączony GPS lub oczekiwanie na pozycję. Symulacja nie
zmienia magazynu, odkryć ani XP. Zmiana miejsca resetuje podgląd.

## Integracja

1. Szymon dostarcza aktualną pozycję, jej ważność i status lokalizacji.
   Przekazujemy status jako `locationStatus`: `loading`, `ready`, `denied`,
   `disabled` lub `unavailable`. Po utracie aktualnego pomiaru nie używamy
   starej odległości jako ważnej pozycji.
2. Mateusz oblicza odległość do współrzędnych miejsca i weryfikuje zasięg
   w przypadku użycia odkrywania. UI otrzymuje `distanceMeters` oraz
   `canDiscover`. Nie wylicza samodzielnie uprawnień do odkrycia.
3. Przekazujemy te wartości do `PlaceRadar` w ekranie szczegółów.
   `canDiscover` bez ważnej odległości i statusu `ready` nie pokazuje zasięgu.
4. Przycisk odkrycia wywoła osobny przypadek użycia. Dopiero jego sukces
   aktualizuje odkrycie i XP zapisane przez repozytorium Natalii.

Radar ilustruje bliskość; nie wskazuje kierunku marszu. Animacja zmienia
wyłącznie skalę i przezroczystość z `useNativeDriver: true`. Zatrzymuje się
po opuszczeniu ekranu, przejściu aplikacji w tło i przy braku pozycji.
Ustawienie systemowe ograniczenia ruchu wyłącza pulsowanie.
