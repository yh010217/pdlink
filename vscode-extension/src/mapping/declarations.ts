import { javaDeclarations, normalizeJavaParams } from './javaDeclarations';
import { jsDeclarations } from './jsDeclarations';
import { pythonDeclarations } from './pythonDeclarations';
import { Declaration, SourceLanguage, SymbolResolution } from './types';

/**
 * 언어별 선언 목록과 심볼 찾기 (T2-07). 규칙·예시표: tasks/spec-link-file-format.md.
 * VS Code API에 의존하지 않는 순수 함수 — node:test로 예시표를 검증한다.
 */
export function listDeclarations(language: SourceLanguage, text: string): Declaration[] {
  switch (language) {
    case 'java':
      return javaDeclarations(text);
    case 'js':
    case 'ts':
      return jsDeclarations(text);
    case 'python':
      return pythonDeclarations(text);
  }
}

/** `symbol`을 선언 목록에서 찾는다. 같은 이름이 여러 개면 첫 번째 (Java 괄호 생략만 AMBIGUOUS) */
export function resolveSymbol(language: SourceLanguage, decls: Declaration[], symbol: string): SymbolResolution {
  const target = symbol.trim();
  if (language !== 'java') {
    const found = decls.find((d) => d.symbol === target);
    return found ? { status: 'OK', line: found.line } : { status: 'SYMBOL_NOT_FOUND' };
  }

  const hash = target.indexOf('#');
  if (hash < 0) {
    const found = decls.find((d) => d.kind === 'type' && d.symbol === target);
    return found ? { status: 'OK', line: found.line } : { status: 'SYMBOL_NOT_FOUND' };
  }
  const container = target.slice(0, hash).trim();
  const member = target.slice(hash + 1).trim();
  const open = member.indexOf('(');
  if (open >= 0) {
    const name = member.slice(0, open).trim();
    const close = member.lastIndexOf(')');
    const params = normalizeJavaParams(member.slice(open + 1, close > open ? close : member.length));
    const found = decls.find((d) => d.container === container && d.name === name && d.params === params);
    return found ? { status: 'OK', line: found.line } : { status: 'SYMBOL_NOT_FOUND' };
  }
  const candidates = decls.filter((d) => d.container === container && d.name === member);
  if (candidates.length === 0) return { status: 'SYMBOL_NOT_FOUND' };
  if (candidates.length > 1) return { status: 'AMBIGUOUS' };
  return { status: 'OK', line: candidates[0].line };
}

/**
 * 매핑 파일에 쓸 표기 (C-33): Java 메서드·생성자는 괄호를 생략해도 후보가 1개면 생략, 아니면 괄호까지.
 * 다른 언어·타입·필드는 정식 표기 그대로.
 */
export function symbolForMapping(language: SourceLanguage, decls: Declaration[], decl: Declaration): string {
  if (language !== 'java' || decl.params === undefined) return decl.symbol;
  const sameName = decls.filter((d) => d.container === decl.container && d.name === decl.name);
  return sameName.length === 1 ? `${decl.container}#${decl.name}` : decl.symbol;
}

/** 커서 줄(1-base)에 가장 가까운 선언: 그 줄의 선언, 없으면 위쪽에서 가장 가까운 선언 */
export function declarationNear(decls: Declaration[], line: number): Declaration | undefined {
  let best: Declaration | undefined;
  for (const d of decls) {
    if (d.line <= line && (!best || d.line >= best.line)) best = d;
  }
  return best;
}
