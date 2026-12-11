import type { Event, GeoCoordinates } from '../domain/entities/Event';
import type { IScoutRepository } from '../domain/repositories/IScoutRepository';
import { DISCOVERY_RADIUS_METERS, distanceToEvent, isWithinDiscoveryRadius } from '../domain/rules/geo';

export type ClockProvider = () => Date;

export type DiscoverResult =
  | { ok: true; distanceMeters: number; xpGained: number }
  | { ok: false; reason: 'already-discovered' | 'no-coordinates' | 'too-far' | 'save-failed'; message: string; distanceMeters?: number };

/**
 * Odkrywa miejsce, jeśli użytkownik jest w promieniu 25 m.
 * Odległość jest liczona tutaj, a nie w UI, więc nie da się odkryć miejsca „na skróty”.
 */
export class DiscoverEventUseCase {
  constructor(
    private readonly repository: IScoutRepository,
    private readonly clock: ClockProvider = () => new Date(),
    private readonly radiusMeters = DISCOVERY_RADIUS_METERS,
  ) {}

  async execute(event: Event, userCoords: GeoCoordinates): Promise<DiscoverResult> {
    if (event.isDiscovered) {
      return { ok: false, reason: 'already-discovered', message: 'To miejsce jest już odkryte.' };
    }

    const distanceMeters = distanceToEvent(event, userCoords);
    if (distanceMeters === undefined) {
      return { ok: false, reason: 'no-coordinates', message: 'To miejsce nie ma współrzędnych GPS.' };
    }

    if (!isWithinDiscoveryRadius(distanceMeters, this.radiusMeters)) {
      return {
        ok: false,
        reason: 'too-far',
        distanceMeters,
        message: `Jesteś ${Math.round(distanceMeters)} m od miejsca. Podejdź na ${this.radiusMeters} m lub bliżej.`,
      };
    }

    await this.repository.markDiscovered(event.id, this.clock().toISOString(), distanceMeters);
    return { ok: true, distanceMeters, xpGained: event.xp };
  }
}
