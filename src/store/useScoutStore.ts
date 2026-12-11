import { useStore } from 'zustand';
import { useCases } from '../di/container';
import { createScoutStore, type ScoutState } from './createScoutStore';

/** Jeden wspólny store dla wszystkich ekranów. */
export const scoutStore = createScoutStore(useCases);

export function useScoutStore<T>(selector: (state: ScoutState) => T): T {
  return useStore(scoutStore, selector);
}
