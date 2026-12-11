/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Event } from '../src/domain/entities/Event';
import { ALL_CATEGORIES, filterEvents, getCategories } from '../src/domain/rules/filterEvents';
import { calculateDistanceMeters, distanceToEvent, isWithinDiscoveryRadius } from '../src/domain/rules/geo';
import { calculateLevel, calculateTotalXp } from '../src/domain/rules/progress';
import { validateEvent } from '../src/domain/rules/validateEvent';

function place(overrides: Partial<Event> = {}): Event {
  return {
    id: 'zuraw', title: 'Żuraw nad Motławą', description: 'Portowy dźwig', category: 'Historia',
    location: 'Długie Pobrzeże', quest: '', xp: 100, isDiscovered: false,
    latitude: 54.3506, longitude: 18.6575, ...overrides,
  };
}

test('haversine: same point is 0 m', () => {
  assert.equal(calculateDistanceMeters({ latitude: 54.35, longitude: 18.65 }, { latitude: 54.35, longitude: 18.65 }), 0);
});

test('haversine: Żuraw → Neptun is roughly 370 m', () => {
  const d = calculateDistanceMeters({ latitude: 54.3506, longitude: 18.6575 }, { latitude: 54.3486, longitude: 18.6532 });
  assert.ok(d > 300 && d < 400, `got ${d}`);
});

test('distanceToEvent is undefined without user position or place coordinates', () => {
  assert.equal(distanceToEvent(place(), null), undefined);
  assert.equal(distanceToEvent(place({ latitude: undefined, longitude: undefined }), { latitude: 54, longitude: 18 }), undefined);
});

test('discovery radius includes the 25 m boundary', () => {
  assert.equal(isWithinDiscoveryRadius(25), true);
  assert.equal(isWithinDiscoveryRadius(25.1), false);
  assert.equal(isWithinDiscoveryRadius(Number.NaN), false);
});

test('filterEvents matches category and case-insensitive Polish text', () => {
  const events = [place(), place({ id: 'neptun', title: 'Fontanna Neptuna', category: 'Zabytki', description: '', location: 'Długi Targ' })];
  assert.deepEqual(filterEvents(events, { query: 'ŻURAW', category: ALL_CATEGORIES }).map((e) => e.id), ['zuraw']);
  assert.deepEqual(filterEvents(events, { query: '', category: 'Zabytki' }).map((e) => e.id), ['neptun']);
  assert.deepEqual(filterEvents(events, { query: 'długi targ', category: 'Historia' }), []);
  assert.deepEqual(getCategories(events), ['Historia', 'Zabytki']);
});

test('XP and level are computed from discovered places only', () => {
  assert.equal(calculateTotalXp([place({ isDiscovered: true }), place({ xp: 75 })]), 100);
  assert.equal(calculateLevel(0), 1);
  assert.equal(calculateLevel(99), 1);
  assert.equal(calculateLevel(100), 2);
  assert.equal(calculateLevel(-5), 1);
});

test('validateEvent rejects bad data and accepts a correct place', () => {
  assert.deepEqual(validateEvent(place()), []);
  assert.ok(validateEvent(place({ title: '  ' })).length > 0);
  assert.ok(validateEvent(place({ xp: -1 })).length > 0);
  assert.ok(validateEvent(place({ latitude: 120 })).length > 0);
  assert.ok(validateEvent(place({ longitude: undefined })).length > 0);
});
