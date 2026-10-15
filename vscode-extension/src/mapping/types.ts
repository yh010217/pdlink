/** 매핑 파일 언어 = 소스 언어 (C-32) */
export type SourceLanguage = 'java' | 'js' | 'ts' | 'python';

export const SOURCE_LANGUAGES: readonly SourceLanguage[] = ['java', 'js', 'ts', 'python'];

export type DeclarationKind =
  | 'type'
  | 'method'
  | 'constructor'
  | 'field'
  | 'enumConstant'
  | 'function'
  | 'variable'
  | 'member';

export interface Declaration {
  /** 정식 표기. Java 메서드·생성자는 항상 괄호(파라미터 타입)까지 */
  symbol: string;
  /** 1-base 줄 (선언 이름이 있는 줄) */
  line: number;
  kind: DeclarationKind;
  /** Java 멤버의 소속 타입 (`Outer.Inner`) — 괄호 생략 매칭·도구 표기용 */
  container?: string;
  /** Java 멤버 이름 */
  name?: string;
  /** Java 메서드·생성자의 정규화된 파라미터 타입 (`Order, List`) */
  params?: string;
}

/** 형식 문서 "결과 상태" */
export type LinkStatus =
  | 'OK'
  | 'FILE_NOT_FOUND'
  | 'SYMBOL_NOT_FOUND'
  | 'AMBIGUOUS'
  | 'LANGUAGE_MISMATCH'
  | 'INVALID';

export type SymbolResolution = { status: 'OK'; line: number } | { status: 'SYMBOL_NOT_FOUND' | 'AMBIGUOUS' };
