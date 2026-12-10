import { safeFetchJson } from "./networkHelper";
import {
  sanitizeEventOrPlace,
  normalizeDateString,
} from "../database/validation";
import {
  upsertPlacesBatch,
  getPlaces,
  PlaceRecord,
  PlaceSource,
} from "../database/eventRepository";
import type { Event } from "../types/event";

/**
 * Oficjalne publiczne endpointy Otwartych Danych Gdańska / ZTM / TRISTAR.
 * Wszystkie zapytania są chronione przez safeFetchJson oraz fallback do SQLite (offline).
 */
const GDANSK_ENDPOINTS = {
  // Otwarte dane Gdańska (CKAN API - katalog / zasoby miejskie i kulturalne)
  gdanskOpenData:
    "https://ckan.multimediagdansk.pl/api/3/action/package_search?q=wydarzenia+gdansk&rows=15",
  // ZTM Gdańsk - tablica odjazdów dla przykładowego głównego węzła (Dworzec Główny / Wrzeszcz)
  ztmDeparturesBase: "https://ckan2.multimediagdansk.pl/departures",
  // TRISTAR / Otwarte dane Gdańska - komunikaty i utrudnienia drogowe
  tristarMessages:
    "https://ckan.multimediagdansk.pl/api/3/action/package_search?q=tristar+komunikaty&rows=10",
};

export interface ZtmDepartureItem {
  id: string;
  routeId: string;
  headsign: string;
  estimatedTime: string;
  theoreticalTime: string;
  delayInSeconds: number;
  stopId: number;
}

export interface CitySyncResult {
  places: PlaceRecord[];
  fromCache: boolean;
  warnings: string[];
}

/**
 * 1. Pobiera otwarte dane miejskie Gdańska i mapuje je na bezpieczny model Event/Place.
 */
async function fetchGdanskEvents(): Promise<{
  items: Array<Event & { source: PlaceSource }>;
  error?: string;
}> {
  const res = await safeFetchJson<any>(GDANSK_ENDPOINTS.gdanskOpenData, {
    timeoutMs: 8000,
  });
  if (!res.ok || !res.data?.result?.results) {
    return {
      items: [],
      error: res.error ?? "Brak danych z portalu Otwarte Dane Gdańska.",
    };
  }

  const results = Array.isArray(res.data.result.results)
    ? res.data.result.results
    : [];
  const mapped: Array<Event & { source: PlaceSource }> = results.map(
    (pkg: any, idx: number) => {
      const rawDate =
        pkg?.metadata_modified ||
        pkg?.metadata_created ||
        new Date().toISOString();
      const safeItem = sanitizeEventOrPlace({
        id: `gdansk_${pkg?.id ?? idx}`,
        title: pkg?.title || pkg?.name || "Zasób miejski Gdańska",
        description:
          pkg?.notes || "Dane udostępnione przez Otwarte Dane Gdańska.",
        category: "Gdańsk Info",
        date: normalizeDateString(rawDate),
        time: normalizeDateString(rawDate).slice(11, 16),
        location: "Gdańsk",
        latitude: 54.352025,
        longitude: 18.646638,
      });

      return { ...safeItem, source: "gdansk" };
    },
  );

  return { items: mapped };
}

/**
 * 2. Pobiera bieżące odjazdy ZTM Gdańsk dla wybranego przystanku (np. stopId = 1011 Dworzec Główny).
 */
export async function fetchZtmDepartures(stopId = 1011): Promise<{
  departures: ZtmDepartureItem[];
  places: Array<Event & { source: PlaceSource }>;
  error?: string;
}> {
  const url = `${GDANSK_ENDPOINTS.ztmDeparturesBase}?stopId=${encodeURIComponent(String(stopId))}`;
  const res = await safeFetchJson<any>(url, { timeoutMs: 7000 });

  if (!res.ok || !Array.isArray(res.data?.departures)) {
    return {
      departures: [],
      places: [],
      error: res.error ?? "Nie udało się pobrać odjazdów ZTM Gdańsk.",
    };
  }

  const rawDepartures = res.data.departures.slice(0, 10);
  const departures: ZtmDepartureItem[] = rawDepartures.map(
    (d: any, idx: number) => ({
      id: String(d?.id ?? `ztm_${stopId}_${idx}`),
      routeId: String(d?.routeId ?? "?"),
      headsign: String(d?.headsign ?? "Kierunek nieznany"),
      estimatedTime: normalizeDateString(d?.estimatedTime),
      theoreticalTime: normalizeDateString(d?.theoreticalTime),
      delayInSeconds:
        typeof d?.delayInSeconds === "number" ? d.delayInSeconds : 0,
      stopId,
    }),
  );

  const places: Array<Event & { source: PlaceSource }> = departures.map(
    (dep) => {
      const timeStr = dep.estimatedTime.slice(11, 16);
      const delayMin = Math.round(dep.delayInSeconds / 60);
      const delayLabel =
        delayMin > 0 ? ` (opóźnienie +${delayMin} min)` : " (planowo)";

      const safeItem = sanitizeEventOrPlace({
        id: `ztm_${dep.stopId}_${dep.id}`,
        title: `Linia ${dep.routeId} → ${dep.headsign}`,
        description: `Odjazd ZTM z przystanku #${dep.stopId} o godz. ${timeStr}${delayLabel}.`,
        category: "Transport ZTM",
        date: dep.estimatedTime,
        time: timeStr,
        location: `Przystanek ZTM #${dep.stopId}, Gdańsk`,
        latitude: 54.3556,
        longitude: 18.6448,
      });

      return { ...safeItem, source: "ztm" };
    },
  );

  return { departures, places };
}

/**
 * 3. Pobiera komunikaty drogowe TRISTAR z otwartych danych Trójmiasta.
 */
async function fetchTristarAlerts(): Promise<{
  items: Array<Event & { source: PlaceSource }>;
  error?: string;
}> {
  const res = await safeFetchJson<any>(GDANSK_ENDPOINTS.tristarMessages, {
    timeoutMs: 8000,
  });
  if (!res.ok || !res.data?.result?.results) {
    return {
      items: [],
      error: res.error ?? "Brak aktywnych komunikatów TRISTAR.",
    };
  }

  const results = Array.isArray(res.data.result.results)
    ? res.data.result.results
    : [];
  const mapped: Array<Event & { source: PlaceSource }> = results.map(
    (pkg: any, idx: number) => {
      const rawDate =
        pkg?.metadata_modified ||
        pkg?.metadata_created ||
        new Date().toISOString();
      const safeItem = sanitizeEventOrPlace({
        id: `tristar_${pkg?.id ?? idx}`,
        title: `TRISTAR: ${pkg?.title || "Komunikat drogowy"}`,
        description:
          pkg?.notes || "Informacja z systemu zarządzania ruchem TRISTAR.",
        category: "Komunikaty TRISTAR",
        date: normalizeDateString(rawDate),
        time: normalizeDateString(rawDate).slice(11, 16),
        location: "Gdańsk / Trójmiasto (TRISTAR)",
        latitude: 54.372158,
        longitude: 18.638306,
      });

      return { ...safeItem, source: "tristar" };
    },
  );

  return { items: mapped };
}

/**
 * Synchronizuje dane z Gdańska, ZTM i TRISTAR do lokalnej bazy SQLite.
 * Jeśli sieć zawiedzie, bezpiecznie zwraca zapisane dane offline z SQLite.
 */
export async function syncGdanskCityData(
  userId = "default_user",
  stopId = 1011,
): Promise<CitySyncResult> {
  const warnings: string[] = [];

  const [gdanskRes, ztmRes, tristarRes] = await Promise.all([
    fetchGdanskEvents(),
    fetchZtmDepartures(stopId),
    fetchTristarAlerts(),
  ]);

  if (gdanskRes.error) warnings.push(`Gdańsk: ${gdanskRes.error}`);
  if (ztmRes.error) warnings.push(`ZTM: ${ztmRes.error}`);
  if (tristarRes.error) warnings.push(`TRISTAR: ${tristarRes.error}`);

  const fetchedAll = [
    ...gdanskRes.items,
    ...ztmRes.places,
    ...tristarRes.items,
  ];

  if (fetchedAll.length > 0) {
    upsertPlacesBatch(fetchedAll);
  }

  const offlinePlaces = getPlaces(userId);
  return {
    places: offlinePlaces,
    fromCache: fetchedAll.length === 0,
    warnings,
  };
}
