import type { SpaceSummary } from '@/entities/space';
import { IconButton, IconStar } from '@/shared/ui';
import { useSpaceFavorites } from './context';

export function SpaceFavoriteButton({ space }: { space: SpaceSummary }) {
  const { favorites, favoriteIds, saving, toggleFavorite } = useSpaceFavorites();
  const active = favoriteIds.has(space.id);

  return (
    <IconButton
      size="lg"
      className="space-favorite-button"
      disabled={!favorites}
      aria-disabled={saving || undefined}
      aria-pressed={active}
      aria-label={`${space.title}: 자주 쓰는 Space`}
      title={active ? '자주 쓰는 Space에서 제거' : '자주 쓰는 Space에 추가'}
      onClick={() => void toggleFavorite(space.id)}
    >
      <IconStar size={17} fill={active ? 'currentColor' : 'none'} />
    </IconButton>
  );
}
