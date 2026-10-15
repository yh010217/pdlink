/**
 * 선언 찾기용 소스 전처리 (T2-07, tasks/spec-link-file-format.md "위치 찾기 규칙" 1단계).
 * 주석·문자열을 공백으로 지우되 줄 구조와 글자 위치는 그대로 둔다.
 */

/** 줄바꿈을 뺀 글자를 공백으로 */
function blank(chars: string[], from: number, to: number) {
  for (let k = from; k < to && k < chars.length; k++) {
    if (chars[k] !== '\n' && chars[k] !== '\r') chars[k] = ' ';
  }
}

/** 한 줄 문자열: 닫는 따옴표 다음 위치, 못 닫으면 줄 끝(줄바꿈 위치) */
function skipLineString(text: string, start: number): number {
  const quote = text[start];
  let j = start + 1;
  while (j < text.length) {
    const ch = text[j];
    if (ch === '\\') {
      j += 2;
      continue;
    }
    if (ch === quote) return j + 1;
    if (ch === '\n') return j;
    j++;
  }
  return text.length;
}

/** 템플릿 리터럴 `…${…}…` 통째로 (중첩 템플릿 포함) */
function skipTemplate(text: string, start: number): number {
  let j = start + 1;
  while (j < text.length) {
    const ch = text[j];
    if (ch === '\\') {
      j += 2;
      continue;
    }
    if (ch === '`') return j + 1;
    if (ch === '$' && text[j + 1] === '{') {
      j = skipTemplateExpression(text, j + 2);
      continue;
    }
    j++;
  }
  return text.length;
}

function skipTemplateExpression(text: string, start: number): number {
  let depth = 1;
  let j = start;
  while (j < text.length) {
    const ch = text[j];
    if (ch === '`') {
      j = skipTemplate(text, j);
      continue;
    }
    if (ch === '"' || ch === "'") {
      j = skipLineString(text, j);
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return j + 1;
    j++;
  }
  return text.length;
}

/** Java·JS/TS: `//`, `/* *\/`, 따옴표 문자열, (Java) 텍스트 블록, (JS) 템플릿 */
export function stripCLike(text: string, options: { textBlocks: boolean; templates: boolean }): string {
  const chars = text.split('');
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    const d = text[i + 1];
    let end = -1;
    if (c === '/' && d === '/') {
      end = text.indexOf('\n', i);
      if (end < 0) end = text.length;
    } else if (c === '/' && d === '*') {
      end = text.indexOf('*/', i + 2);
      end = end < 0 ? text.length : end + 2;
    } else if (options.textBlocks && text.startsWith('"""', i)) {
      let j = i + 3;
      while (j < text.length && !text.startsWith('"""', j)) j += text[j] === '\\' ? 2 : 1;
      end = Math.min(text.length, j + 3);
    } else if (c === '"' || c === "'") {
      end = skipLineString(text, i);
    } else if (options.templates && c === '`') {
      end = skipTemplate(text, i);
    }
    if (end >= 0) {
      blank(chars, i, end);
      i = end;
    } else {
      i++;
    }
  }
  return chars.join('');
}

/** Python: `#`, 따옴표 문자열, `'''`·`"""` */
export function stripPython(text: string): string {
  const chars = text.split('');
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    let end = -1;
    if (c === '#') {
      end = text.indexOf('\n', i);
      if (end < 0) end = text.length;
    } else if (text.startsWith('"""', i) || text.startsWith("'''", i)) {
      const triple = text.slice(i, i + 3);
      let j = i + 3;
      while (j < text.length && !text.startsWith(triple, j)) j += text[j] === '\\' ? 2 : 1;
      end = Math.min(text.length, j + 3);
    } else if (c === '"' || c === "'") {
      end = skipLineString(text, i);
    }
    if (end >= 0) {
      blank(chars, i, end);
      i = end;
    } else {
      i++;
    }
  }
  return chars.join('');
}

export interface Token {
  text: string;
  /** 0-base 줄 */
  line: number;
  /** 텍스트 안 위치 */
  pos: number;
  /** 줄의 첫 토큰 */
  firstOnLine: boolean;
  ident: boolean;
}

const IDENT = /[A-Za-z_$\u00C0-\uFFFF][\w$\u00C0-\uFFFF]*/y;
const NUMBER = /\d[\w.]*/y;

/** 이름·숫자·`...`·한 글자 기호로 나눈다. `hashNames`면 `#name`(JS private)도 이름 */
export function tokenize(text: string, options: { hashNames?: boolean } = {}): Token[] {
  const tokens: Token[] = [];
  let line = 0;
  let lineStart = true;
  let i = 0;
  const push = (tokenText: string, ident: boolean) => {
    tokens.push({ text: tokenText, line, pos: i, firstOnLine: lineStart, ident });
    lineStart = false;
    i += tokenText.length;
  };
  while (i < text.length) {
    const c = text[i];
    if (c === '\n') {
      line++;
      lineStart = true;
      i++;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v') {
      i++;
      continue;
    }
    IDENT.lastIndex = i;
    let m = IDENT.exec(text);
    if (m) {
      push(m[0], true);
      continue;
    }
    if (options.hashNames && c === '#') {
      IDENT.lastIndex = i + 1;
      m = IDENT.exec(text);
      if (m) {
        push(`#${m[0]}`, true);
        continue;
      }
    }
    NUMBER.lastIndex = i;
    m = NUMBER.exec(text);
    if (m) {
      push(m[0], false);
      continue;
    }
    if (text.startsWith('...', i)) {
      push('...', false);
      continue;
    }
    push(c, false);
  }
  return tokens;
}

/** `tokens[open]`이 `(`일 때 짝 `)`의 인덱스 (없으면 마지막) */
export function matchParen(tokens: Token[], open: number): number {
  let depth = 0;
  for (let k = open; k < tokens.length; k++) {
    if (tokens[k].text === '(') depth++;
    else if (tokens[k].text === ')' && --depth === 0) return k;
  }
  return tokens.length - 1;
}
