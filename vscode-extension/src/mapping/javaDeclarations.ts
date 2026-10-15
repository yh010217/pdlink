import { matchParen, stripCLike, Token, tokenize } from './source';
import { Declaration } from './types';

/**
 * Java 선언 찾기 (T2-07). 규칙: tasks/spec-link-file-format.md — 타입·메서드·생성자·필드·enum 상수.
 * 텍스트 규칙만 쓰고 PSI는 쓰지 않는다 (J-L-04).
 */

const KEYWORDS = new Set([
  'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const', 'continue',
  'default', 'do', 'double', 'else', 'enum', 'extends', 'final', 'finally', 'float', 'for', 'goto', 'if',
  'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'native', 'new', 'package', 'private',
  'protected', 'public', 'return', 'short', 'static', 'strictfp', 'super', 'switch', 'synchronized', 'this',
  'throw', 'throws', 'transient', 'try', 'void', 'volatile', 'while', 'var', 'yield', 'sealed', 'permits',
]);

/** 키워드지만 타입 자리에 오는 것 */
const TYPE_KEYWORDS = new Set(['boolean', 'byte', 'char', 'short', 'int', 'long', 'float', 'double', 'void', 'var']);

/** 생성자 이름 앞에 오면 선언이 아님 (호출·생성) */
const NOT_BEFORE_CONSTRUCTOR = new Set(['=', '.', '(', ',', '@', 'new', 'return', 'throw', '?', ':']);

/** 메서드 `)` 다음에 와야 선언 */
const AFTER_METHOD = new Set(['{', ';', 'throws', 'default', '[']);

const TYPE_DECL_KEYWORDS = new Set(['class', 'interface', 'enum', 'record']);

interface Scope {
  kind: 'top' | 'type' | 'block';
  qual?: string;
  simple?: string;
  paren: number;
  /** 필드 초기값(`=` 뒤) 안 — `;`까지 선언 인식 안 함 */
  inInit: boolean;
  isEnum?: boolean;
  /** enum 상수 구간 (첫 `;` 전) */
  enumConstants?: boolean;
  expectConstant?: boolean;
}

function isTypeToken(token: Token | undefined): boolean {
  if (!token) return false;
  if (token.text === '>' || token.text === ']') return true;
  return token.ident && (!KEYWORDS.has(token.text) || TYPE_KEYWORDS.has(token.text));
}

export function javaDeclarations(text: string): Declaration[] {
  const stripped = stripCLike(text, { textBlocks: true, templates: false });
  const tokens = tokenize(stripped);
  const decls: Declaration[] = [];
  const stack: Scope[] = [{ kind: 'top', paren: 0, inInit: false }];
  /** 타입 선언 헤더를 읽는 중 (`class X extends Y` … `{`) */
  let pending: { qual: string; simple: string; isEnum: boolean; level: Scope } | null = null;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const cur = stack[stack.length - 1];

    switch (t.text) {
      case '(':
        cur.paren++;
        continue;
      case ')':
        cur.paren = Math.max(0, cur.paren - 1);
        continue;
      case '{':
        if (pending && pending.level === cur) {
          stack.push({
            kind: 'type',
            qual: pending.qual,
            simple: pending.simple,
            paren: 0,
            inInit: false,
            isEnum: pending.isEnum,
            enumConstants: pending.isEnum,
            expectConstant: pending.isEnum,
          });
        } else {
          stack.push({ kind: 'block', paren: 0, inInit: false });
        }
        pending = null;
        continue;
      case '}':
        if (stack.length > 1) stack.pop();
        continue;
      case ';':
        if (cur.paren === 0) {
          cur.inInit = false;
          if (cur.enumConstants) cur.enumConstants = false;
          if (pending?.level === cur) pending = null;
        }
        continue;
      case ',':
        if (cur.enumConstants && cur.paren === 0) cur.expectConstant = true;
        continue;
      case '=':
        if (cur.kind === 'type' && cur.paren === 0) cur.inInit = true;
        continue;
      case '@': {
        if (tokens[i + 1]?.text === 'interface') continue; // @interface → 아래 타입 선언에서
        // 어노테이션 건너뛰기: @a.b.C(…)
        let j = i + 1;
        while (tokens[j + 1]?.text === '.' && tokens[j + 2]?.ident) j += 2;
        if (tokens[j + 1]?.text === '(') j = matchParen(tokens, j + 1);
        i = j;
        continue;
      }
    }

    if (!t.ident) continue;

    // 타입 선언
    const next = tokens[i + 1];
    if (TYPE_DECL_KEYWORDS.has(t.text) && tokens[i - 1]?.text !== '.' && next?.ident) {
      const isRecordName = t.text !== 'record' || tokens[i + 2]?.text === '(' || tokens[i + 2]?.text === '<';
      if (isRecordName) {
        const declarable = cur.kind === 'top' || (cur.kind === 'type' && cur.paren === 0 && !cur.inInit);
        if (declarable) {
          const qual = cur.kind === 'type' ? `${cur.qual}.${next.text}` : next.text;
          decls.push({ symbol: qual, line: next.line + 1, kind: 'type' });
          pending = { qual, simple: next.text, isEnum: t.text === 'enum', level: cur };
        }
        i++;
        continue;
      }
    }

    if (cur.kind !== 'type' || cur.paren !== 0) continue;
    if (pending?.level === cur) continue; // 중첩 타입 헤더 안

    if (cur.enumConstants) {
      if (cur.expectConstant) {
        decls.push({
          symbol: `${cur.qual}#${t.text}`,
          line: t.line + 1,
          kind: 'enumConstant',
          container: cur.qual,
          name: t.text,
        });
        cur.expectConstant = false;
      }
      continue;
    }
    if (cur.inInit || KEYWORDS.has(t.text)) continue;

    const prev = tokens[i - 1];
    if (next?.text === '(') {
      const close = matchParen(tokens, i + 1);
      const isConstructor = t.text === cur.simple;
      const prevOk = isConstructor ? !NOT_BEFORE_CONSTRUCTOR.has(prev?.text ?? '') : isTypeToken(prev);
      const after = tokens[close + 1];
      if (prevOk && after && AFTER_METHOD.has(after.text)) {
        const params = normalizeJavaParams(stripped.slice(next.pos + 1, tokens[close].pos));
        decls.push({
          symbol: `${cur.qual}#${t.text}(${params})`,
          line: t.line + 1,
          kind: isConstructor ? 'constructor' : 'method',
          container: cur.qual,
          name: t.text,
          params,
        });
      }
      i = close; // 괄호 안은 건너뜀 (짝이 맞으므로 paren 수는 그대로)
      continue;
    }
    if (next && (next.text === '=' || next.text === ';' || next.text === ',' || next.text === '[') && isTypeToken(prev)) {
      decls.push({ symbol: `${cur.qual}#${t.text}`, line: t.line + 1, kind: 'field', container: cur.qual, name: t.text });
    }
  }
  return decls;
}

/** 최상위 쉼표로 나누기 (`<>` `()` `[]` `{}` 안 쉼표는 무시) */
function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let k = 0; k < text.length; k++) {
    const ch = text[k];
    if (ch === '<' || ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === '>' || ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(text.slice(start, k));
      start = k + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((p) => p.trim()).filter((p) => p.length > 0);
}

const PARAM_TOKEN = /\.\.\.|\[\s*\]|[A-Za-z_$\u00C0-\uFFFF][\w$\u00C0-\uFFFF]*(?:\s*\.\s*[A-Za-z_$\u00C0-\uFFFF][\w$\u00C0-\uFFFF]*)*/g;

/** 파라미터 하나 → 타입 (`@NonNull final java.util.Map<K, V> m` → `Map`, `String a[]` → `String[]`) */
function normalizeParam(param: string): string {
  let text = param.replace(/@[\w$.]+(\s*\([^()]*\))?/g, ' ');
  let previous: string;
  do {
    previous = text;
    text = text.replace(/<[^<>]*>/g, ' ');
  } while (text !== previous);
  const tokens = (text.match(PARAM_TOKEN) ?? []).filter((tok) => tok !== 'final');
  const wordIndexes = tokens.map((tok, k) => (tok === '...' || tok.startsWith('[') ? -1 : k)).filter((k) => k >= 0);
  if (wordIndexes.length === 0) return '';
  const typeIndex = wordIndexes[0];
  const nameIndex = wordIndexes.length >= 2 ? wordIndexes[wordIndexes.length - 1] : -1;
  const typeWord = tokens[typeIndex].replace(/\s+/g, '');
  let result = typeWord.slice(typeWord.lastIndexOf('.') + 1);
  for (let k = typeIndex + 1; k < tokens.length; k++) {
    if (k === nameIndex) continue;
    const tok = tokens[k];
    if (tok === '...') result += '...';
    else if (tok.startsWith('[')) result += '[]';
  }
  return result;
}

/** 파라미터 목록 정규화 — 선언·`symbol` 양쪽에 같은 규칙 (형식 문서 "파라미터 타입 정규화") */
export function normalizeJavaParams(params: string): string {
  return splitTopLevel(params).map(normalizeParam).filter((p) => p.length > 0).join(', ');
}
