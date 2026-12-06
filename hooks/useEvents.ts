import { useEffect } from 'react';
import { useScoutStore } from '../src/store/useScoutStore';

export function useEvents() {
  const events = useScoutStore((state) => state.events);
  const isLoading = useScoutStore((state) => state.isLoading);
  const error = useScoutStore((state) => state.error);
  const load = useScoutStore((state) => state.load);
  useEffect(() => { void load(); }, [load]);
  return { events, isLoading, error, retry: load };
}
