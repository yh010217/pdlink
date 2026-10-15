import { matchParen, stripCLike, Token, tokenize } from './source';
import { Declaration } from './types';

/**
 * JS/TS 선언 찾기 (T2-07). 규칙: tasks/spec-link-file-format.md —
 * 최상위 함수·변수·클래스·(TS)interface/type/enum, 클래스 멤버(`Class.member`).
 */

/** 최상위 선언 앞에 붙는 수식어 */
const TOP_MODIFIERS = new Set(['export', 'default', 'declare', 'abstract', 'async']);

/** 클래스 멤버 이름 앞 수식어 */
const MEMBER_MODIFIERS = new Set([
  'public', 'private', 'protected', 'static', 'readonly', 'abstract', 'override', 'declare', 'async', 'get', 'set',
  'accessor',
]);

/** 멤버 이름 다음에 올 수 있는 글자 */
const MEMBER_FOLLOW = new Set(['(', '=', ':', ';', '?', '!', '<']);

const RESERVED = new Set([
  'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do', 'else', 'enum',
  'export', 'extends', 'false', 'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof', 'new', 'null',
  'return', 'super', 'switch', 'this', 'throw', 'true', 'try', 'typeof', 'var', 'void', 'while', 'with', 'let',
  'yield', 'await',
]);

interface Scope {
  kind: 'top' | 'class' | 'block';
  name?: string;
  paren: number;
  /** 다음 토큰이 멤버 시작 위치인지 (클래스 본문 시작, `;`·`}` 뒤) */
  memberStart: boolean;
}

/** 이름 다음이 멤버 이름 자리로 끝나는지: 기호 / 줄 끝 / 클래스 끝 */
function endsMemberName(name: Token, next: Token | undefined): boolean {
  return !next || MEMBER_FOLLOW.has(next.text) || next.line !== name.line || next.text === '}';
}

export function jsDeclarations(text: string): Declaration[] {
  const tokens = tokenize(stripCLike(text, { textBlocks: false, templates: true }), { hashNames: true });
  const decls: Declaration[] = [];
  const stack: Scope[] = [{ kind: 'top', paren: 0, memberStart: false }];
  let pendingClass: { name: string; level: Scope } | null = null;
  /** 이미 읽은 선언 토큰까지는 다시 보지 않음 (여러 줄 데코레이터 등) */
  let scannedUntil = -1;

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
        if (pendingClass && pendingClass.level === cur && cur.paren === 0) {
          stack.push({ kind: 'class', name: pendingClass.name, paren: 0, memberStart: true });
        } else {
          stack.push({ kind: 'block', paren: 0, memberStart: false });
        }
        pendingClass = null;
        continue;
      case '}': {
        if (stack.length > 1) stack.pop();
        const back = stack[stack.length - 1];
        if (back.kind === 'class') back.memberStart = true;
        continue;
      }
      case ';':
        if (cur.paren === 0 && cur.kind === 'class') cur.memberStart = true;
        continue;
    }

    if (cur.paren !== 0 || i <= scannedUntil) {
      if (cur.kind === 'class') cur.memberStart = false;
      continue;
    }

    if (cur.kind === 'top') {
      const prev = tokens[i - 1];
      const boundary = !prev || prev.text === ';' || prev.text === '}' || t.firstOnLine;
      if (boundary && t.ident) {
        const result = readTopLevel(tokens, i, decls);
        if (result) {
          scannedUntil = result.until;
          if (result.className !== undefined) pendingClass = { name: result.className, level: cur };
        }
      }
      continue;
    }

    if (cur.kind === 'class') {
      if ((cur.memberStart || t.firstOnLine) && cur.name !== undefined) {
        const until = readMember(tokens, i, cur.name, decls);
        if (until >= 0) scannedUntil = until;
      }
      cur.memberStart = false;
    }
  }
  return decls;
}

/** 최상위 문장 하나. 선언이면 기록하고 읽은 위치를 돌려준다 */
function readTopLevel(
  tokens: Token[],
  start: number,
  decls: Declaration[],
): { until: number; className?: string } | null {
  let j = start;
  let isDefault = false;
  while (tokens[j] && TOP_MODIFIERS.has(tokens[j].text) && tokens[j + 1]) {
    if (tokens[j].text === 'default') isDefault = true;
    j++;
  }
  const keyword = tokens[j];
  if (!keyword) return null;
  const next = tokens[j + 1];
  const push = (name: string, line: number, kind: Declaration['kind']) =>
    decls.push({ symbol: name, line: line + 1, kind });

  switch (keyword.text) {
    case 'function': {
      let k = j + 1;
      if (tokens[k]?.text === '*') k++;
      const name = tokens[k];
      if (name?.ident) {
        push(name.text, name.line, 'function');
        return { until: k };
      }
      if (isDefault) {
        push('default', keyword.line, 'function');
        return { until: j };
      }
      return null;
    }
    case 'class': {
      if (next?.ident && next.text !== 'extends' && next.text !== 'implements') {
        push(next.text, next.line, 'type');
        return { until: j + 1, className: next.text };
      }
      if (isDefault) {
        push('default', keyword.line, 'type');
        return { until: j, className: 'default' };
      }
      return null;
    }
    case 'interface':
    case 'enum':
      if (next?.ident) {
        push(next.text, next.line, 'type');
        return { until: j + 1 };
      }
      return null;
    case 'type':
      if (next?.ident && (tokens[j + 2]?.text === '=' || tokens[j + 2]?.text === '<')) {
        push(next.text, next.line, 'type');
        return { until: j + 1 };
      }
      return null;
    case 'const':
    case 'let':
    case 'var':
      if (keyword.text === 'const' && next?.text === 'enum' && tokens[j + 2]?.ident) {
        push(tokens[j + 2].text, tokens[j + 2].line, 'type');
        return { until: j + 2 };
      }
      if (next?.ident && !RESERVED.has(next.text)) {
        push(next.text, next.line, 'variable');
        return { until: j + 1 };
      }
      return null;
    default:
      return null;
  }
}

/** 클래스 멤버 하나. 기록했으면 이름 토큰 위치, 아니면 -1 */
function readMember(tokens: Token[], start: number, className: string, decls: Declaration[]): number {
  let j = start;
  // 데코레이터: @a.b(…)
  while (tokens[j]?.text === '@') {
    j++;
    while (tokens[j + 1]?.text === '.' && tokens[j + 2]?.ident) j += 2;
    if (tokens[j + 1]?.text === '(') j = matchParen(tokens, j + 1);
    j++;
  }
  // 수식어 (바로 뒤가 멤버 이름 끝이면 수식어가 아니라 이름)
  while (tokens[j] && (tokens[j].text === '*' || MEMBER_MODIFIERS.has(tokens[j].text))) {
    if (tokens[j].text !== '*' && endsMemberName(tokens[j], tokens[j + 1])) break;
    j++;
  }
  const name = tokens[j];
  if (!name?.ident) return -1;
  if (!endsMemberName(name, tokens[j + 1])) return -1;
  decls.push({ symbol: `${className}.${name.text}`, line: name.line + 1, kind: 'member' });
  return j;
}
