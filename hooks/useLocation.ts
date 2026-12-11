import { useContext } from 'react';
import { LocationContext } from '../context/LocationContext';

export type { UserCoordinates } from '../context/LocationContext';

/** Pozycja użytkownika ze wspólnego LocationProvider (app/_layout.tsx). */
export function useLocation() {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation musi być użyty wewnątrz LocationProvider.');
  }
  return context;
}
