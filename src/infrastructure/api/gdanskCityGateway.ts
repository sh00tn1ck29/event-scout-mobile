import type {
  CityPlace,
  ZtmDeparture,
} from "../../domain/entities/cityQuestEntities";
import type { CityDataGateway } from "../../domain/repositories/contracts";
import { parseIsoUtcOrNull } from "../../domain/utils/rules";
import { safeFetchJson } from "../../../services/networkHelper";

const ENDPOINTS = {
  gdanskCultureAndTourism:
    "https://ckan.multimediagdansk.pl/api/3/action/package_search?q=(zabytki+OR+pomniki+przyrody+OR+punkty+widokowe+OR+turystyka)&rows=20",
  ztmDeparturesBase: "https://ckan2.multimediagdansk.pl/departures",
  tristarAlerts:
    "https://ckan.multimediagdansk.pl/api/3/action/package_search?q=tristar+utrudnienia+OR+komunikaty&rows=10",
};

export class GdanskCityGateway implements CityDataGateway {
  async fetchGdanskCulturalAndTourismPlaces(): Promise<CityPlace[]> {
    const res = await safeFetchJson<any>(ENDPOINTS.gdanskCultureAndTourism, {
      timeoutMs: 8000,
    });
    const list = Array.isArray(res.data?.result?.results)
      ? res.data.result.results
      : [];
    const nowIso = new Date().toISOString();

    return list.map((pkg: any, idx: number): CityPlace => {
      const dateIsoUtc =
        parseIsoUtcOrNull(pkg?.metadata_modified) ??
        parseIsoUtcOrNull(pkg?.metadata_created) ??
        nowIso;

      return {
        id: `gdansk_${String(pkg?.id ?? idx)}`,
        title: String(pkg?.title ?? pkg?.name ?? "Punkt turystyczny Gdańsk"),
        description: String(
          pkg?.notes ?? "Zasób otwartych danych Gdańska (Kultura i Turystyka).",
        ),
        category: "Gdańsk Kultura i Turystyka",
        source: "gdansk",
        dateIsoUtc,
        time: dateIsoUtc.slice(11, 16),
        location: "Gdańsk",
        latitude: 54.352025,
        longitude: 18.646638,
        updatedAtIsoUtc: nowIso,
      };
    });
  }

  async fetchZtmDepartures(stopId: number): Promise<{
    departures: ZtmDeparture[];
    places: CityPlace[];
  }> {
    const url = `${ENDPOINTS.ztmDeparturesBase}?stopId=${encodeURIComponent(
      String(stopId),
    )}`;
    const res = await safeFetchJson<any>(url, { timeoutMs: 7000 });
    const rawDeps = Array.isArray(res.data?.departures)
      ? res.data.departures.slice(0, 12)
      : [];
    const nowIso = new Date().toISOString();

    const departures: ZtmDeparture[] = rawDeps.map((d: any, idx: number) => {
      const est = parseIsoUtcOrNull(d?.estimatedTime) ?? nowIso;
      const theo = parseIsoUtcOrNull(d?.theoreticalTime) ?? est;
      return {
        id: String(d?.id ?? `ztm_${stopId}_${idx}`),
        routeId: String(d?.routeId ?? "?"),
        headsign: String(d?.headsign ?? "Kierunek nieznany"),
        estimatedTimeIsoUtc: est,
        theoreticalTimeIsoUtc: theo,
        delayInSeconds:
          typeof d?.delayInSeconds === "number" ? d.delayInSeconds : 0,
        stopId,
      };
    });

    const places: CityPlace[] = departures.map((dep) => ({
      id: `ztm_${dep.stopId}_${dep.id}`,
      title: `ZTM Linia ${dep.routeId} → ${dep.headsign}`,
      description: `Odjazd z przystanku #${dep.stopId} o ${dep.estimatedTimeIsoUtc.slice(
        11,
        16,
      )} UTC.`,
      category: "Transport ZTM",
      source: "ztm",
      dateIsoUtc: dep.estimatedTimeIsoUtc,
      time: dep.estimatedTimeIsoUtc.slice(11, 16),
      location: `Przystanek ZTM #${dep.stopId}, Gdańsk`,
      latitude: 54.3556,
      longitude: 18.6448,
      updatedAtIsoUtc: nowIso,
    }));

    return { departures, places };
  }

  async fetchTristarAlerts(): Promise<CityPlace[]> {
    const res = await safeFetchJson<any>(ENDPOINTS.tristarAlerts, {
      timeoutMs: 8000,
    });
    const list = Array.isArray(res.data?.result?.results)
      ? res.data.result.results
      : [];
    const nowIso = new Date().toISOString();

    return list.map((pkg: any, idx: number): CityPlace => {
      const dateIsoUtc =
        parseIsoUtcOrNull(pkg?.metadata_modified) ??
        parseIsoUtcOrNull(pkg?.metadata_created) ??
        nowIso;

      return {
        id: `tristar_${String(pkg?.id ?? idx)}`,
        title: `TRISTAR: ${String(pkg?.title ?? "Komunikat o utrudnieniach")}`,
        description: String(
          pkg?.notes ?? "Komunikat drogowy z systemu TRISTAR.",
        ),
        category: "Komunikaty TRISTAR",
        source: "tristar",
        dateIsoUtc,
        time: dateIsoUtc.slice(11, 16),
        location: "Gdańsk (TRISTAR)",
        latitude: 54.372158,
        longitude: 18.638306,
        updatedAtIsoUtc: nowIso,
      };
    });
  }
}
