import { copyText } from '@/shared/lib';
import { toast } from '@/shared/ui';

export async function copySpaceBlockLink(spaceId: string, blockId: string) {
  const url = new URL(`/spaces/${encodeURIComponent(spaceId)}`, window.location.origin);
  url.searchParams.set('block', blockId);
  if (await copyText(url.href)) toast('블록 링크를 복사했습니다.', 'success');
  else toast('블록 링크를 복사하지 못했습니다.', 'error');
}
