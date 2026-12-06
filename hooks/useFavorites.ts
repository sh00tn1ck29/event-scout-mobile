import { useScoutStore } from '../src/store/useScoutStore';

export function useFavorites() {
  const favoriteIds = useScoutStore((state) => state.favoriteIds);
  const toggleFavorite = useScoutStore((state) => state.toggleFavorite);
  return { favoriteIds, toggleFavorite, isFavorite: (id: string) => favoriteIds.has(id) };
}
