/**
 * Encja domenowa: miejsce w Gdańsku z questem do odkrycia.
 * Czysty TypeScript — bez importów z React Native, SQLite ani Expo.
 */
export interface ImageCredit {
  author: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  category: string;
  /** Liczba punktów doświadczenia za odkrycie miejsca. */
  xp: number;
  /** Czy użytkownik odkrył już to miejsce (stan zapisany w bazie). */
  isDiscovered: boolean;
  /** Treść zadania, widoczna po odkryciu. */
  quest: string;
  location: string;
  latitude?: number;
  longitude?: number;
  /** Odległość od użytkownika; wyliczana na bieżąco z GPS, nie zapisywana w bazie. */
  distanceMeters?: number;
  imageUrl?: string;
  /** Identyfikator obrazka z `require()`; dostarcza go warstwa infrastruktury. */
  imageAsset?: number;
  imageCredit?: ImageCredit;
}

/** Współrzędne GPS — wspólny typ dla domeny i warstwy lokalizacji. */
export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}
