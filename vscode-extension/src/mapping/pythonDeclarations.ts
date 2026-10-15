import { stripPython } from './source';
import { Declaration } from './types';

/**
 * Python 선언 찾기 (T2-07). 규칙: tasks/spec-link-file-format.md —
 * 모듈 수준 함수·변수, 클래스(중첩), 메서드, 클래스 변수. 함수 안에 정의된 것은 제외.
 */

const KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del',
  'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
  'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
]);

const DEF = /^(?:async\s+)?def\s+([^\W\d]\w*)/u;
const CLASS = /^class\s+([^\W\d]\w*)/u;
const VARIABLE = /^([^\W\d]\w*)\s*(=(?!=)|:(?!=))(.*)$/u;

interface Scope {
  indent: number;
  kind: 'class' | 'def';
  name: string;
}

function measureIndent(line: string): number {
  let width = 0;
  for (const ch of line) {
    if (ch === ' ') width++;
    else if (ch === '\t') width = Math.floor(width / 8) * 8 + 8;
    else break;
  }
  return width;
}

export function pythonDeclarations(text: string): Declaration[] {
  const lines = stripPython(text).split('\n');
  const decls: Declaration[] = [];
  const stack: Scope[] = [];
  let bracketDepth = 0;
  let continued = false;

  lines.forEach((raw, index) => {
    const line = raw.replace(/\r$/, '');
    const isContinuation = bracketDepth > 0 || continued;
    for (const ch of line) {
      if (ch === '(' || ch === '[' || ch === '{') bracketDepth++;
      else if (ch === ')' || ch === ']' || ch === '}') bracketDepth = Math.max(0, bracketDepth - 1);
    }
    continued = /\\\s*$/.test(line);
    if (isContinuation || line.trim() === '') return;

    // 들여쓰기가 같거나 깊은 범위는 닫힘 (if/try 등 블록은 범위로 치지 않음 → 바깥 범위)
    const indent = measureIndent(line);
    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) stack.pop();

    const content = line.trimStart();
    const insideDef = stack.some((s) => s.kind === 'def');
    const path = stack.map((s) => s.name).join('.');
    const qualify = (name: string) => (path ? `${path}.${name}` : name);
    const lineNo = index + 1;

    let m = DEF.exec(content);
    if (m) {
      if (!insideDef) decls.push({ symbol: qualify(m[1]), line: lineNo, kind: stack.length ? 'method' : 'function' });
      stack.push({ indent, kind: 'def', name: m[1] });
      return;
    }
    m = CLASS.exec(content);
    if (m) {
      if (!insideDef) decls.push({ symbol: qualify(m[1]), line: lineNo, kind: 'type' });
      stack.push({ indent, kind: 'class', name: m[1] });
      return;
    }
    if (insideDef) return;
    m = VARIABLE.exec(content);
    if (m && !KEYWORDS.has(m[1])) {
      // `NAME:` 뒤가 비면 블록 시작(예: 키워드 아닌 레이블)이지 타입 표기가 아님
      if (m[2] === ':' && m[3].trim() === '') return;
      decls.push({ symbol: qualify(m[1]), line: lineNo, kind: stack.length ? 'member' : 'variable' });
    }
  });
  return decls;
}
