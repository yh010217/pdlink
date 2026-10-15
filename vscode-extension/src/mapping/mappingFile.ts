import { listDeclarations, resolveSymbol } from './declarations';
import { LinkStatus, SourceLanguage } from './types';

/**
 * 매핑 파일 `.devpbara/{언어}[.{이름}].json` 읽기·검증 (T2-07, C-30~C-33).
 * 형식: tasks/spec-link-file-format.md. 순수 함수 (VS Code API 없음).
 */

export const MAPPING_DIR = '.devpbara';

const FILE_NAME = /^(java|js|ts|python)(\..+)?\.json$/;
const SPEC_ID = /^SPEC-\d+$/;

const EXTENSIONS: Record<SourceLanguage, readonly string[]> = {
  java: ['.java'],
  js: ['.js', '.jsx', '.mjs', '.cjs'],
  ts: ['.ts', '.tsx', '.mts', '.cts'],
  python: ['.py'],
};

export interface MappingLink {
  spec: string;
  /** 저장소 루트 기준 상대 경로 (`/` 구분) */
  file: string;
  /** 없으면 파일 단위 연결 (1번 줄) */
  symbol?: string;
  note?: string;
  /** `links` 안 순서 (0-base) — 삭제·경고 위치용 */
  index: number;
}

export interface InvalidLink {
  index: number;
  reason: string;
}

export interface ParsedMappingFile {
  language: SourceLanguage;
  links: MappingLink[];
  invalid: InvalidLink[];
  /** 파일 전체 오류 (JSON 문법, 모르는 버전 등) — 있으면 links는 비어 있음 */
  error?: string;
}

/** 파일 이름 → 언어. 규칙에 안 맞으면 undefined (무시할 파일) */
export function mappingFileLanguage(fileName: string): SourceLanguage | undefined {
  const m = FILE_NAME.exec(fileName);
  return m ? (m[1] as SourceLanguage) : undefined;
}

/** 매핑 언어가 대상 파일 확장자를 허용하는지 */
export function languageAllowsFile(language: SourceLanguage, filePath: string): boolean {
  const lower = filePath.toLowerCase();
  return EXTENSIONS[language].some((ext) => lower.endsWith(ext));
}

/** 소스 파일 경로 → 그 파일을 매핑할 언어 (확장자 기준) */
export function languageOfSourceFile(filePath: string): SourceLanguage | undefined {
  return (Object.keys(EXTENSIONS) as SourceLanguage[]).find((lang) => languageAllowsFile(lang, filePath));
}

export function parseMappingFile(language: SourceLanguage, text: string): ParsedMappingFile {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (e) {
    return { language, links: [], invalid: [], error: `JSON 형식 오류: ${e instanceof Error ? e.message : String(e)}` };
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { language, links: [], invalid: [], error: '최상위는 객체여야 합니다 ({ "version": 1, "links": [...] })' };
  }
  const root = data as { version?: unknown; links?: unknown };
  if (root.version !== undefined && root.version !== 1) {
    return { language, links: [], invalid: [], error: `지원하지 않는 version: ${String(root.version)}` };
  }
  if (root.links === undefined) return { language, links: [], invalid: [] };
  if (!Array.isArray(root.links)) {
    return { language, links: [], invalid: [], error: '"links"는 배열이어야 합니다' };
  }

  const links: MappingLink[] = [];
  const invalid: InvalidLink[] = [];
  const seen = new Set<string>();
  root.links.forEach((item: unknown, index: number) => {
    const reason = validate(item);
    if (reason) {
      invalid.push({ index, reason });
      return;
    }
    const entry = item as { spec: string; file: string; symbol?: string; note?: string };
    const symbol = entry.symbol?.trim() || undefined;
    const file = normalizeRelativePath(entry.file.trim());
    const key = `${entry.spec}\n${file}\n${symbol ?? ''}`;
    if (seen.has(key)) return; // 같은 (spec, file, symbol)은 하나로
    seen.add(key);
    links.push({ spec: entry.spec, file, symbol, note: entry.note, index });
  });
  return { language, links, invalid };
}

function validate(item: unknown): string | undefined {
  if (typeof item !== 'object' || item === null || Array.isArray(item)) return '항목은 객체여야 합니다';
  const entry = item as Record<string, unknown>;
  if (typeof entry.spec !== 'string' || !SPEC_ID.test(entry.spec)) return '"spec"은 SPEC-숫자 형식이어야 합니다';
  if (typeof entry.file !== 'string' || entry.file.trim() === '') return '"file"이 없습니다';
  const path = entry.file.trim().replace(/\\/g, '/');
  if (path.startsWith('/') || /^[A-Za-z]:/.test(path) || path.split('/').includes('..')) {
    return '"file"은 저장소 안의 상대 경로여야 합니다';
  }
  if (entry.symbol !== undefined && typeof entry.symbol !== 'string') return '"symbol"은 문자열이어야 합니다';
  if (entry.note !== undefined && typeof entry.note !== 'string') return '"note"는 문자열이어야 합니다';
  return undefined;
}

export type LinkResolution = { status: 'OK'; line: number } | { status: Exclude<LinkStatus, 'OK'> };

/**
 * 연결 하나의 위치 찾기. `fileText`가 undefined면 파일 없음.
 * `symbol`이 없으면 파일 단위 (1번 줄).
 */
export function resolveLink(language: SourceLanguage, link: MappingLink, fileText: string | undefined): LinkResolution {
  if (!languageAllowsFile(language, link.file)) return { status: 'LANGUAGE_MISMATCH' };
  if (fileText === undefined) return { status: 'FILE_NOT_FOUND' };
  if (!link.symbol) return { status: 'OK', line: 1 };
  return resolveSymbol(language, listDeclarations(language, fileText), link.symbol);
}

/** 상태 → 사람이 읽을 이유 */
export function statusMessage(status: LinkStatus): string {
  switch (status) {
    case 'OK':
      return '연결됨';
    case 'FILE_NOT_FOUND':
      return '파일 없음';
    case 'SYMBOL_NOT_FOUND':
      return '심볼 없음 (이름·시그니처 변경 또는 삭제)';
    case 'AMBIGUOUS':
      return '같은 이름이 여러 개 — 괄호로 파라미터 타입을 적어 주세요';
    case 'LANGUAGE_MISMATCH':
      return '매핑 파일 언어와 파일 확장자가 다름';
    case 'INVALID':
      return '항목 형식 오류';
  }
}

/** 파일 경로 정규화 (`./a\\b` → `a/b`) */
export function normalizeRelativePath(path: string): string {
  return path.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
}
