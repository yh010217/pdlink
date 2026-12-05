import { createContext, useContext } from 'react';
import type { SpaceSummary } from '@/entities/space';

interface SpaceFavorites {
  favorites: SpaceSummary[] | null;
  favoriteIds: ReadonlySet<string>;
  error: string;
  saving: boolean;
  retry: () => void;
  toggleFavorite: (id: string) => Promise<void>;
  updateFavoriteTitle: (space: SpaceSummary) => void;
}

export const SpaceFavoritesContext = createContext<SpaceFavorites | null>(null);

export function useSpaceFavorites() {
  const favorites = useContext(SpaceFavoritesContext);
  if (!favorites) throw new Error('SpaceFavoritesProvider is missing');
  return favorites;
}
