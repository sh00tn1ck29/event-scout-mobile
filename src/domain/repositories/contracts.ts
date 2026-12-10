import type {
  AuthUser,
  BoundingBox,
  CityPlace,
  Discovery,
  Quest,
  UserXp,
  ZtmDeparture,
} from "../entities/cityQuestEntities";

export interface PlaceRepository {
  ensureInitialized(): Promise<void>;
  getAllPlaces(userId?: string): Promise<CityPlace[]>;
  getPlacesInBoundingBox(
    box: BoundingBox,
    userId?: string,
  ): Promise<CityPlace[]>;
  upsertPlacesBatch(places: CityPlace[]): Promise<void>;
  setFavorite(
    placeId: string,
    isFavorite: boolean,
    userId?: string,
  ): Promise<void>;
}

export interface QuestAndXpRepository {
  ensureInitialized(): Promise<void>;
  getQuests(): Promise<Quest[]>;
  upsertQuest(quest: Quest): Promise<void>;
  completeQuestTransaction(params: {
    questId: string;
    userId: string;
    discoveredAtIsoUtc: string;
    distanceMeters: number;
  }): Promise<{ xpState: UserXp; discovery: Discovery | null }>;
  getUserXp(userId?: string): Promise<UserXp>;
  getDiscoveries(userId?: string): Promise<Discovery[]>;
}

export interface AuthRepository {
  ensureInitialized(): Promise<void>;
  registerUser(
    username: string,
    password: string,
    email?: string,
  ): Promise<{ ok: boolean; user?: AuthUser; error?: string }>;
  loginUser(
    usernameOrEmail: string,
    password: string,
  ): Promise<{ ok: boolean; user?: AuthUser; error?: string }>;
}

export interface CityDataGateway {
  fetchGdanskCulturalAndTourismPlaces(): Promise<CityPlace[]>;
  fetchZtmDepartures(stopId: number): Promise<{
    departures: ZtmDeparture[];
    places: CityPlace[];
  }>;
  fetchTristarAlerts(): Promise<CityPlace[]>;
}

export type ClockProvider = () => Date;
