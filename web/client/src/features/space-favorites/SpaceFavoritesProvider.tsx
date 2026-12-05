import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  addFavoriteSpace,
  fetchFavoriteSpaces,
  removeFavoriteSpace,
  type SpaceSummary,
} from '@/entities/space';
import { errorMessage } from '@/shared/api';
import { toast } from '@/shared/ui';
import { SpaceFavoritesContext } from './context';

export function SpaceFavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<SpaceSummary[] | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const mutationPending = useRef(false);
  const favoriteIds = useMemo(() => new Set(favorites?.map(({ id }) => id)), [favorites]);

  useEffect(() => {
    const request = new AbortController();
    fetchFavoriteSpaces(request.signal)
      .then((spaces) => {
        if (!request.signal.aborted) setFavorites(spaces);
      })
      .catch((err) => {
        if (!request.signal.aborted) setError(errorMessage(err));
      });
    return () => request.abort();
  }, [attempt]);

  function retry() {
    setError('');
    setAttempt((count) => count + 1);
  }

  async function toggleFavorite(id: string) {
    if (!favorites || mutationPending.current) return;
    mutationPending.current = true;
    setSaving(true);
    try {
      if (favoriteIds.has(id)) {
        await removeFavoriteSpace(id);
        setFavorites((current) => current?.filter((space) => space.id !== id) ?? null);
      } else {
        const favorite = await addFavoriteSpace(id);
        setFavorites((current) => current && [favorite, ...current]);
      }
    } catch (err) {
      toast(`자주 쓰는 Space를 변경하지 못했습니다. ${errorMessage(err)}`, 'error');
    } finally {
      mutationPending.current = false;
      setSaving(false);
    }
  }

  function updateFavoriteTitle({ id, title }: SpaceSummary) {
    setFavorites((current) =>
      current?.map((space) => (space.id === id ? { id, title } : space)) ?? null,
    );
  }

  return (
    <SpaceFavoritesContext
      value={{ favorites, favoriteIds, error, saving, retry, toggleFavorite, updateFavoriteTitle }}
    >
      {children}
    </SpaceFavoritesContext>
  );
}
