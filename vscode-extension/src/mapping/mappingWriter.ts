import { MappingLink } from './mappingFile';

/** Update only links, preserving unknown fields and refusing malformed documents. */
export function editMapping(text: string, change: (links: unknown[]) => unknown[]): string {
  const root = JSON.parse(text.replace(/^\uFEFF/, '')) as Record<string, unknown>;
  if (!root || typeof root !== 'object' || Array.isArray(root) ||
      (root.version !== undefined && root.version !== 1) ||
      (root.links !== undefined && !Array.isArray(root.links))) {
    throw new Error('매핑 파일의 version / links 형식을 먼저 고쳐 주세요.');
  }
  const links = change((root.links as unknown[] | undefined) ?? []);
  const key = (value: unknown) => {
    const item = value as Partial<MappingLink> | null;
    return `${item?.file ?? ''}\n${item?.symbol ?? ''}\n${item?.spec ?? ''}`;
  };
  links.sort((a, b) => key(a).localeCompare(key(b)));
  return JSON.stringify({ ...root, version: 1, links }, null, 2) + '\n';
}

export function sameLink(value: unknown, link: Pick<MappingLink, 'spec' | 'file' | 'symbol'>): boolean {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<MappingLink>;
  return item.spec === link.spec && item.file === link.file && (item.symbol?.trim() || '') === (link.symbol ?? '');
}
