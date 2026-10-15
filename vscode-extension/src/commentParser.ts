/**
 * `@spec` 주석 인식 (T2-02). 규칙·예시는 tasks/spec-comment-format.md (C-23) — 모든 Step 공통.
 * VS Code API에 의존하지 않는 순수 함수라 node:test로 테스트한다.
 */

/** 그룹 1 = 스펙 ID. 공통 문서의 정규식과 반드시 같게 유지 */
export const SPEC_COMMENT_PATTERN = /@spec(?:-id)?:\s*(?:\S*\/view\/)?(SPEC-\d+)/g;

export interface SpecReference {
  specId: string;
  /** 0-base 줄 번호 */
  line: number;
  /** 줄 안에서 매칭 시작/끝 (0-base, end는 미포함) */
  start: number;
  end: number;
}

/** 한 줄에서 찾은 스펙 참조 (여러 개 가능). */
export function findInLine(text: string, line = 0): SpecReference[] {
  const result: SpecReference[] = [];
  const pattern = new RegExp(SPEC_COMMENT_PATTERN.source, 'g');
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    result.push({ specId: match[1], line, start: match.index, end: match.index + match[0].length });
  }
  return result;
}

/** 문서 전체 텍스트에서 찾은 스펙 참조. */
export function findSpecReferences(text: string): SpecReference[] {
  const lines = text.split(/\r?\n/);
  return lines.flatMap((lineText, index) => (lineText.includes('@spec') ? findInLine(lineText, index) : []));
}
