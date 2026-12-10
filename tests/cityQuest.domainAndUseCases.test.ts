import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";
import {
  calculateDistanceMeters,
  calculateLevel,
  evaluateFogOfWar,
  parseIsoUtcOrNull,
} from "../src/domain/utils/rules";
import {
  CompleteQuestAtLocationUseCase,
  GetPlacesInAreaUseCase,
  SyncGdanskCityDataUseCase,
} from "../src/use-cases/cityQuestUseCases";
import type {
  CityDataGateway,
  PlaceRepository,
  QuestAndXpRepository,
} from "../src/domain/repositories/contracts";
import type {
  CityPlace,
  Quest,
} from "../src/domain/entities/cityQuestEntities";

describe("CityQuest Domain & Use Cases (Data & Security Lead)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-06-15T10:30:00.000Z"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });
  const mockFn = () => jest.fn<(...args: any[]) => any>();
  const samplePlace: CityPlace = {
    id: "place_zuraw",
    title: "Żuraw nad Motławą",
    description: "Zabytkowy dźwig portowy w Gdańsku.",
    category: "Zabytki",
    source: "gdansk",
    dateIsoUtc: "2026-06-15T10:00:00.000Z",
    time: "10:00",
    location: "Szeroka 67, Gdańsk",
    latitude: 54.3495,
    longitude: 18.6584,
    updatedAtIsoUtc: "2026-06-15T10:00:00.000Z",
  };

  const sampleQuest: Quest = {
    id: "quest_zuraw",
    placeId: "place_zuraw",
    title: "Tajemnica Żurawia",
    description: "Odszukaj tablicę z datą odbudowy.",
    xpReward: 120,
    isCompleted: false,
    completedAtIsoUtc: null,
  };

  test("1. Haversine liczy poprawną odległość w metrach dla bliskich punktów w Gdańsku", () => {
    const dist = calculateDistanceMeters(
      { latitude: 54.3495, longitude: 18.6584 },
      { latitude: 54.34965, longitude: 18.6584 },
    );
    expect(dist).toBeGreaterThan(10);
    expect(dist).toBeLessThan(25);
  });

  test("2. Mgła Wojny ukrywa szczegóły questu, gdy gracz jest dalej niż 25 m", () => {
    const res = evaluateFogOfWar(
      sampleQuest,
      { latitude: 54.3495, longitude: 18.6584 },
      { latitude: 54.352, longitude: 18.6584 },
    );
    expect(res.isFogged).toBe(true);
    expect(res.quest.description).toContain("≤ 25 m");
  });

  test("3. Mgła Wojny odsłania szczegóły questu, gdy gracz jest w promieniu <= 25 m", () => {
    const res = evaluateFogOfWar(
      sampleQuest,
      { latitude: 54.3495, longitude: 18.6584 },
      { latitude: 54.3496, longitude: 18.6584 },
    );
    expect(res.isFogged).toBe(false);
    expect(res.quest.description).toBe("Odszukaj tablicę z datą odbudowy.");
  });

  test("4. parseIsoUtcOrNull bezpiecznie obsługuje null, undefined, błędne daty i format PL", () => {
    expect(parseIsoUtcOrNull(null)).toBeNull();
    expect(parseIsoUtcOrNull(undefined)).toBeNull();
    expect(parseIsoUtcOrNull("nie-data")).toBeNull();
    expect(parseIsoUtcOrNull("15.06.2026 12:15")).toBe(
      "2026-06-15T12:15:00.000Z",
    );
  });

  test("5. calculateLevel poprawnie wyznacza poziom na podstawie punktów XP", () => {
    expect(calculateLevel(0)).toBe(1);
    expect(calculateLevel(99)).toBe(1);
    expect(calculateLevel(100)).toBe(2);
    expect(calculateLevel(250)).toBe(3);
  });

  test("6. GetPlacesInAreaUseCase wywołuje repozytorium z prostokątem Bounding Box", async () => {
    const getPlacesInBoundingBox = mockFn().mockResolvedValue([samplePlace]);
    const placeRepo = {
      ensureInitialized: mockFn().mockResolvedValue(undefined),
      getAllPlaces: mockFn().mockResolvedValue([samplePlace]),
      getPlacesInBoundingBox,
      upsertPlacesBatch: mockFn().mockResolvedValue(undefined),
      setFavorite: mockFn().mockResolvedValue(undefined),
    } as unknown as PlaceRepository;

    const useCase = new GetPlacesInAreaUseCase(placeRepo);
    const box = { minLat: 54.34, maxLat: 54.36, minLon: 18.64, maxLon: 18.67 };
    const result = await useCase.execute(box, "u1");

    expect(getPlacesInBoundingBox).toHaveBeenCalledWith(box, "u1");
    expect(result).toHaveLength(1);
  });

  test("7. CompleteQuestAtLocationUseCase używa fake clock i przyznaje XP w promieniu <= 25 m", async () => {
    const completeQuestTransaction = mockFn().mockResolvedValue({
      xpState: {
        userId: "u1",
        xp: 120,
        level: 2,
        updatedAtIsoUtc: "2026-06-15T10:30:00.000Z",
      },
      discovery: null,
    });

    const placeRepo = {
      ensureInitialized: mockFn().mockResolvedValue(undefined),
      getAllPlaces: mockFn().mockResolvedValue([samplePlace]),
      getPlacesInBoundingBox: mockFn().mockResolvedValue([]),
      upsertPlacesBatch: mockFn().mockResolvedValue(undefined),
      setFavorite: mockFn().mockResolvedValue(undefined),
    } as unknown as PlaceRepository;

    const questRepo = {
      ensureInitialized: mockFn().mockResolvedValue(undefined),
      getQuests: mockFn().mockResolvedValue([sampleQuest]),
      upsertQuest: mockFn().mockResolvedValue(undefined),
      completeQuestTransaction,
      getUserXp: mockFn(),
      getDiscoveries: mockFn(),
    } as unknown as QuestAndXpRepository;

    const useCase = new CompleteQuestAtLocationUseCase(
      placeRepo,
      questRepo,
      () => new Date(),
    );

    const res = await useCase.execute({
      questId: "quest_zuraw",
      userId: "u1",
      userCoords: { latitude: 54.34955, longitude: 18.6584 },
    });

    expect(res.ok).toBe(true);
    expect(res.xpState?.xp).toBe(120);
    expect(completeQuestTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        questId: "quest_zuraw",
        discoveredAtIsoUtc: "2026-06-15T10:30:00.000Z",
      }),
    );
  });

  test("8. SyncGdanskCityDataUseCase wraca do pamięci offline gdy API rzuca błąd", async () => {
    const placeRepo = {
      ensureInitialized: mockFn().mockResolvedValue(undefined),
      getAllPlaces: mockFn().mockResolvedValue([samplePlace]),
      getPlacesInBoundingBox: mockFn().mockResolvedValue([]),
      upsertPlacesBatch: mockFn().mockResolvedValue(undefined),
      setFavorite: mockFn().mockResolvedValue(undefined),
    } as unknown as PlaceRepository;

    const gateway = {
      fetchGdanskCulturalAndTourismPlaces: mockFn().mockRejectedValue(
        new Error("Network down"),
      ),
      fetchZtmDepartures: mockFn().mockRejectedValue(new Error("ZTM timeout")),
      fetchTristarAlerts: mockFn().mockRejectedValue(
        new Error("TRISTAR error"),
      ),
    } as unknown as CityDataGateway;

    const useCase = new SyncGdanskCityDataUseCase(placeRepo, gateway);
    const res = await useCase.execute({ userId: "u1", ztmStopId: 1011 });

    expect(res.fromOfflineCache).toBe(true);
    expect(res.places).toHaveLength(1);
    expect(res.warnings).toHaveLength(3);
  });
});
