import type {
  BoundingBox,
  CityPlace,
  Discovery,
  FogOfWarQuest,
  GeoCoordinates,
  Quest,
  UserXp,
  ZtmDeparture,
} from "../domain/entities/cityQuestEntities";
import type {
  CityDataGateway,
  ClockProvider,
  PlaceRepository,
  QuestAndXpRepository,
} from "../domain/repositories/contracts";

import {
  calculateDistanceMeters,
  evaluateFogOfWar,
  FOG_OF_WAR_RADIUS_METERS,
} from "../domain/utils/rules";

export class GetPlacesInAreaUseCase {
  constructor(private readonly placeRepo: PlaceRepository) {}

  async execute(
    box: BoundingBox,
    userId = "default_user",
  ): Promise<CityPlace[]> {
    await this.placeRepo.ensureInitialized();
    return this.placeRepo.getPlacesInBoundingBox(box, userId);
  }
}

export interface SyncCityDataResult {
  places: CityPlace[];
  departures: ZtmDeparture[];
  fromOfflineCache: boolean;
  warnings: string[];
}

export class SyncGdanskCityDataUseCase {
  constructor(
    private readonly placeRepo: PlaceRepository,
    private readonly cityGateway: CityDataGateway,
  ) {}

  async execute(
    params: {
      userId?: string;
      ztmStopId?: number;
    } = {},
  ): Promise<SyncCityDataResult> {
    const userId = params.userId ?? "default_user";
    const ztmStopId = params.ztmStopId ?? 1011;
    const warnings: string[] = [];
    const fetchedPlaces: CityPlace[] = [];
    let departures: ZtmDeparture[] = [];

    await this.placeRepo.ensureInitialized();

    const [gdanskRes, ztmRes, tristarRes] = await Promise.allSettled([
      this.cityGateway.fetchGdanskCulturalAndTourismPlaces(),
      this.cityGateway.fetchZtmDepartures(ztmStopId),
      this.cityGateway.fetchTristarAlerts(),
    ]);

    if (gdanskRes.status === "fulfilled") {
      fetchedPlaces.push(...gdanskRes.value);
    } else {
      warnings.push("Gdańsk (Kultura i Turystyka): błąd pobierania danych.");
    }

    if (ztmRes.status === "fulfilled") {
      departures = ztmRes.value.departures;
      fetchedPlaces.push(...ztmRes.value.places);
    } else {
      warnings.push("ZTM Live: błąd pobierania odjazdów.");
    }

    if (tristarRes.status === "fulfilled") {
      fetchedPlaces.push(...tristarRes.value);
    } else {
      warnings.push("TRISTAR: błąd pobierania komunikatów.");
    }

    if (fetchedPlaces.length > 0) {
      await this.placeRepo.upsertPlacesBatch(fetchedPlaces);
    }

    const places = await this.placeRepo.getAllPlaces(userId);
    return {
      places,
      departures,
      fromOfflineCache: fetchedPlaces.length === 0,
      warnings,
    };
  }
}

export class GetQuestsWithFogOfWarUseCase {
  constructor(
    private readonly placeRepo: PlaceRepository,
    private readonly questRepo: QuestAndXpRepository,
  ) {}

  async execute(params: {
    userId?: string;
    userCoords: GeoCoordinates | null;
    unlockRadiusMeters?: number;
  }): Promise<FogOfWarQuest[]> {
    const userId = params.userId ?? "default_user";
    const radius = params.unlockRadiusMeters ?? FOG_OF_WAR_RADIUS_METERS;

    await Promise.all([
      this.placeRepo.ensureInitialized(),
      this.questRepo.ensureInitialized(),
    ]);

    const [quests, places] = await Promise.all([
      this.questRepo.getQuests(),
      this.placeRepo.getAllPlaces(userId),
    ]);

    const placeCoordsMap = new Map<string, GeoCoordinates>();
    for (const place of places) {
      if (
        typeof place.latitude === "number" &&
        typeof place.longitude === "number"
      ) {
        placeCoordsMap.set(place.id, {
          latitude: place.latitude,
          longitude: place.longitude,
        });
      }
    }

    return quests.map((q: Quest) => {
      const coords = q.placeId ? (placeCoordsMap.get(q.placeId) ?? null) : null;
      return evaluateFogOfWar(q, coords, params.userCoords, radius);
    });
  }
}

export interface CompleteQuestResult {
  ok: boolean;
  error?: string;
  distanceMeters?: number;
  xpState?: UserXp;
  discovery?: Discovery | null;
}

export class CompleteQuestAtLocationUseCase {
  constructor(
    private readonly placeRepo: PlaceRepository,
    private readonly questRepo: QuestAndXpRepository,
    private readonly clock: ClockProvider = () => new Date(),
  ) {}

  async execute(params: {
    questId: string;
    userCoords: GeoCoordinates;
    userId?: string;
    unlockRadiusMeters?: number;
  }): Promise<CompleteQuestResult> {
    const userId = params.userId ?? "default_user";
    const radius = params.unlockRadiusMeters ?? FOG_OF_WAR_RADIUS_METERS;

    await Promise.all([
      this.placeRepo.ensureInitialized(),
      this.questRepo.ensureInitialized(),
    ]);

    const [quests, places] = await Promise.all([
      this.questRepo.getQuests(),
      this.placeRepo.getAllPlaces(userId),
    ]);

    const quest = quests.find((item) => item.id === params.questId);
    if (!quest) {
      return { ok: false, error: "Nie znaleziono questu." };
    }

    if (quest.isCompleted) {
      return { ok: false, error: "Quest został już ukończony." };
    }

    const place = quest.placeId
      ? places.find((p) => p.id === quest.placeId)
      : undefined;
    if (
      !place ||
      typeof place.latitude !== "number" ||
      typeof place.longitude !== "number"
    ) {
      return { ok: false, error: "Brak współrzędnych GPS dla miejsca questu." };
    }

    const distanceMeters = calculateDistanceMeters(params.userCoords, {
      latitude: place.latitude,
      longitude: place.longitude,
    });

    if (distanceMeters > radius) {
      return {
        ok: false,
        distanceMeters,
        error: `Odległość wynosi ${distanceMeters} m. Podejdź na ≤ ${radius} m.`,
      };
    }

    const discoveredAtIsoUtc = this.clock().toISOString();
    const txResult = await this.questRepo.completeQuestTransaction({
      questId: quest.id,
      userId,
      discoveredAtIsoUtc,
      distanceMeters,
    });

    return {
      ok: true,
      distanceMeters,
      xpState: txResult.xpState,
      discovery: txResult.discovery,
    };
  }
}

export class ToggleFavoritePlaceUseCase {
  constructor(private readonly placeRepo: PlaceRepository) {}

  async execute(
    placeId: string,
    nextFavorite: boolean,
    userId = "default_user",
  ): Promise<void> {
    await this.placeRepo.ensureInitialized();
    await this.placeRepo.setFavorite(placeId, nextFavorite, userId);
  }
}
