export interface Event {
  id: string;
  title: string;
  description: string;
  category: string;
  xp: number;
  isDiscovered: boolean;
  quest: string;
  distanceMeters?: number;
  location: string;
  imageUrl?: string;
  imageAsset?: number;
  imageCredit?: {
    author: string;
    sourceUrl: string;
    license: string;
    licenseUrl: string;
  };
  latitude?: number;
  longitude?: number;
}
