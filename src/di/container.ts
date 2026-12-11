import { seedPlaces } from '../../data/seedPlaces';
import { SqliteScoutRepository } from '../infrastructure/storage/SqliteScoutRepository';
import { createScoutUseCases } from '../use-cases';

/**
 * Jedyne miejsce, w którym wybieramy implementacje.
 * Żeby uruchomić aplikację bez bazy, podmień repozytorium na
 * `new PreviewScoutRepository(seedPlaces)` — reszta kodu się nie zmienia.
 */
const repository = new SqliteScoutRepository(seedPlaces);

export const useCases = createScoutUseCases(repository);
