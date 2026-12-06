import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createScoutStore, selectTotalXp } from '../src/store/createScoutStore.ts';
import type { IScoutRepository } from '../src/domain/repositories/IScoutRepository.ts';

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function repository(overrides: Partial<IScoutRepository> = {}): IScoutRepository {
  return { getEvents: async () => [], getFavoriteIds: async () => [], setFavorite: async () => {}, ...overrides };
}

test('shares loading across screens and hydrates saved favorites only once', async () => {
  let reads = 0;
  const store = createScoutStore(repository({ getFavoriteIds: async () => { reads++; return ['a']; } }));
  await Promise.all([store.getState().load(), store.getState().load()]);
  await store.getState().load();
  assert.equal(reads, 1);
  assert.equal(store.getState().favoriteIds.has('a'), true);
});

test('updates the favorite immediately, before the write completes', async () => {
  const write = deferred();
  const store = createScoutStore(repository({ setFavorite: () => write.promise }));
  await store.getState().load();
  const saved = store.getState().toggleFavorite('a');
  assert.equal(store.getState().favoriteIds.has('a'), true);
  assert.equal(store.getState().pendingFavoriteIds.has('a'), true);
  write.resolve();
  assert.equal(await saved, true);
  assert.equal(store.getState().pendingFavoriteIds.size, 0);
});

test('failed addition rolls back and reports a dismissible error', async () => {
  const store = createScoutStore(repository({ setFavorite: async () => { throw Error('disk full'); } }));
  await store.getState().load();
  assert.equal(await store.getState().toggleFavorite('a'), false);
  assert.equal(store.getState().favoriteIds.has('a'), false);
  assert.ok(store.getState().favoriteError);
  store.getState().clearFavoriteError();
  assert.equal(store.getState().favoriteError, null);
});

test('failed removal restores the previously saved favorite', async () => {
  const store = createScoutStore(repository({ getFavoriteIds: async () => ['a'], setFavorite: async () => { throw Error('disk full'); } }));
  await store.getState().load();
  await store.getState().toggleFavorite('a');
  assert.equal(store.getState().favoriteIds.has('a'), true);
});

test('rollback preserves another place saved concurrently', async () => {
  const write = deferred();
  const store = createScoutStore(repository({ setFavorite: async (id) => { if (id === 'a') await write.promise; } }));
  await store.getState().load();
  const failed = store.getState().toggleFavorite('a');
  await store.getState().toggleFavorite('b');
  write.reject(Error('disk full'));
  await failed;
  assert.deepEqual([...store.getState().favoriteIds], ['b']);
});

test('repeated taps do not start conflicting writes for the same place', async () => {
  let writes = 0;
  const write = deferred();
  const store = createScoutStore(repository({ setFavorite: () => { writes++; return write.promise; } }));
  await store.getState().load();
  const first = store.getState().toggleFavorite('a');
  assert.equal(await store.getState().toggleFavorite('a'), false);
  assert.equal(writes, 1);
  write.resolve();
  await first;
});

test('loading can be retried after a repository failure', async () => {
  let attempts = 0;
  const store = createScoutStore(repository({ getEvents: () => { if (++attempts === 1) throw Error('unavailable'); return Promise.resolve([]); } }));
  await store.getState().load();
  assert.ok(store.getState().error);
  assert.equal(store.getState().isLoading, false);
  await store.getState().load();
  assert.equal(store.getState().error, null);
  assert.equal(store.getState().isLoaded, true);
});

test('XP includes only discovered places', async () => {
  const store = createScoutStore(repository({ getEvents: async () => [
    { id: 'a', title: 'A', category: 'Historia', location: 'Gdańsk', description: '', quest: '', xp: 100, isDiscovered: true },
    { id: 'b', title: 'B', category: 'Historia', location: 'Gdańsk', description: '', quest: '', xp: 75, isDiscovered: false },
  ] }));
  await store.getState().load();
  assert.equal(selectTotalXp(store.getState()), 100);
});
