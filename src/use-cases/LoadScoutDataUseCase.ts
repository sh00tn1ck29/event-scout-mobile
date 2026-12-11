import type { Event } from '../domain/entities/Event';
import type { IScoutRepository } from '../domain/repositories/IScoutRepository';

export interface ScoutData {
  events: Event[];
  favoriteIds: string[];
}

/** Wczytuje miejsca i ulubione jednym wywołaniem — dla startu aplikacji. */
export class LoadScoutDataUseCase {
  constructor(private readonly repository: IScoutRepository) {}

  async execute(): Promise<ScoutData> {
    const [events, favoriteIds] = await Promise.all([
      this.repository.getEvents(),
      this.repository.getFavoriteIds(),
    ]);
    return { events, favoriteIds };
  }
}
