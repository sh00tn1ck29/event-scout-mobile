/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Event } from '../src/domain/entities/Event';
import { PreviewScoutRepository } from '../src/infrastructure/storage/PreviewScoutRepository';
import { createScoutUseCases } from '../src/use-cases';

const zuraw: Event = {
  id: 'zuraw', title: 'Żuraw', description: '', category: 'Historia', location: 'Gdańsk',
  quest: 'Policz koła', xp: 100, isDiscovered: false, latitude: 54.3506, longitude: 18.6575,
};
const fixedClock = () => new Date('2026-12-10T12:00:00.000Z');

test('LoadScoutData returns events with saved favorites', async () => {
  const repo = new PreviewScoutRepository([zuraw]);
  const useCases = createScoutUseCases(repo, fixedClock);
  await useCases.toggleFavorite.execute('zuraw', true);
  const data = await useCases.loadScoutData.execute();
  assert.equal(data.events.length, 1);
  assert.deepEqual(data.favoriteIds, ['zuraw']);
});

test('DiscoverEvent succeeds within 25 m and persists the discovery', async () => {
  const repo = new PreviewScoutRepository([zuraw]);
  const useCases = createScoutUseCases(repo, fixedClock);
  const result = await useCases.discoverEvent.execute(zuraw, { latitude: 54.3507, longitude: 18.6575 }); // ~11 m
  assert.equal(result.ok, true);
  const [saved] = await repo.getEvents();
  assert.equal(saved.isDiscovered, true);
});

test('DiscoverEvent refuses when the user is too far and saves nothing', async () => {
  let writes = 0;
  const repo = new PreviewScoutRepository([zuraw]);
  repo.markDiscovered = async () => { writes++; };
  const useCases = createScoutUseCases(repo, fixedClock);
  const result = await useCases.discoverEvent.execute(zuraw, { latitude: 54.3486, longitude: 18.6532 });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.reason, 'too-far');
  assert.equal(writes, 0);
});

test('DiscoverEvent refuses places that are already discovered or have no GPS', async () => {
  const useCases = createScoutUseCases(new PreviewScoutRepository([zuraw]), fixedClock);
  const here = { latitude: 54.3506, longitude: 18.6575 };
  const again = await useCases.discoverEvent.execute({ ...zuraw, isDiscovered: true }, here);
  const noGps = await useCases.discoverEvent.execute({ ...zuraw, latitude: undefined, longitude: undefined }, here);
  assert.equal(!again.ok && again.reason, 'already-discovered');
  assert.equal(!noGps.ok && noGps.reason, 'no-coordinates');
});

test('DiscoverEvent records the time from the injected clock', async () => {
  let savedAt = '';
  const repo = new PreviewScoutRepository([zuraw]);
  repo.markDiscovered = async (_id, at) => { savedAt = at; };
  await createScoutUseCases(repo, fixedClock).discoverEvent.execute(zuraw, { latitude: 54.3506, longitude: 18.6575 });
  assert.equal(savedAt, '2026-12-10T12:00:00.000Z');
});
