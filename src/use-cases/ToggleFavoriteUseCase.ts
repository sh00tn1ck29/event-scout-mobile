import type { IScoutRepository } from '../domain/repositories/IScoutRepository';

/** Zapisuje, czy miejsce jest w ulubionych. */
export class ToggleFavoriteUseCase {
  constructor(private readonly repository: IScoutRepository) {}

  execute(eventId: string, isFavorite: boolean): Promise<void> {
    return this.repository.setFavorite(eventId, isFavorite);
  }
}
