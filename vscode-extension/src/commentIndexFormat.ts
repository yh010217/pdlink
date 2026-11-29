import { MAPPING_DIR } from './mapping/mappingFile';

export const COMMENT_INDEX_PATH = `${MAPPING_DIR}/comment-index.json`;

function indexPath(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.includes('\0')) {
    throw new Error('files에는 비어 있지 않은 상대 경로만 넣을 수 있습니다.');
  }
  const path = value.replace(/\\/g, '/');
  const parts = path.split('/');
  const normalized = parts.filter((part) => part !== '.' && part !== '').join('/');
  if (!normalized || path.startsWith('/') || /^[a-z][\w+.-]*:/i.test(normalized) || parts.includes('..')) {
    throw new Error(`저장소 기준 상대 경로가 아닙니다: ${value}`);
  }
  return normalized;
}

/** Preserve the original bytes when the normalized file set did not change. */
export function editCommentIndex(text: string | undefined, update: (files: Set<string>) => void): string | undefined {
  const data: unknown = text === undefined ? { version: 1, files: [] } : JSON.parse(text.replace(/^\uFEFF/, ''));
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('주석 인덱스의 최상위 값은 객체여야 합니다.');
  }
  const root = data as Record<string, unknown>;
  if (root.version !== 1 || !Array.isArray(root.files)) {
    throw new Error('주석 인덱스에는 version: 1과 files 배열이 필요합니다.');
  }
  const original = new Set(root.files.map(indexPath));
  const files = new Set(original);
  update(files);
  if (original.size === files.size && [...files].every((file) => original.has(file))) return undefined;
  return JSON.stringify({ ...root, files: [...files].sort() }, null, 2) + '\n';
}
