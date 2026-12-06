import { useStore } from 'zustand';
import { mockEvents } from '../../data/mockEvents';
import { PreviewScoutRepository } from '../infrastructure/storage/PreviewScoutRepository';
import { createScoutStore, type ScoutState } from './createScoutStore';

// Replace this preview adapter with Natalia's SQLite implementation.
export const scoutStore = createScoutStore(new PreviewScoutRepository(mockEvents));

export function useScoutStore<T>(selector: (state: ScoutState) => T): T {
  return useStore(scoutStore, selector);
}
