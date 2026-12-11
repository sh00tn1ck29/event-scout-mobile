import type { IScoutRepository } from '../domain/repositories/IScoutRepository';
import { DiscoverEventUseCase, type ClockProvider } from './DiscoverEventUseCase';
import { LoadScoutDataUseCase } from './LoadScoutDataUseCase';
import { ToggleFavoriteUseCase } from './ToggleFavoriteUseCase';

export interface ScoutUseCases {
  loadScoutData: LoadScoutDataUseCase;
  toggleFavorite: ToggleFavoriteUseCase;
  discoverEvent: DiscoverEventUseCase;
}

/** Tworzy wszystkie use case'y na jednym repozytorium (używane w DI i w testach). */
export function createScoutUseCases(repository: IScoutRepository, clock?: ClockProvider): ScoutUseCases {
  return {
    loadScoutData: new LoadScoutDataUseCase(repository),
    toggleFavorite: new ToggleFavoriteUseCase(repository),
    discoverEvent: new DiscoverEventUseCase(repository, clock),
  };
}

export type { DiscoverResult, ClockProvider } from './DiscoverEventUseCase';
export type { ScoutData } from './LoadScoutDataUseCase';
