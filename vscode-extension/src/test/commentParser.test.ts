/** tasks/spec-comment-format.md 예시표 (공통 테스트 벡터). 실행: npm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findInLine, findSpecReferences } from '../commentParser';

const CASES: Array<[string, string[]]> = [
  ['// @spec: http://localhost:8085/view/SPEC-104 (결제 예외처리)', ['SPEC-104']],
  ['# @spec: https://devpbara.example.com/view/SPEC-7', ['SPEC-7']],
  ['/* @spec: SPEC-12 */', ['SPEC-12']],
  ['// @spec-id: SPEC-1042', ['SPEC-1042']],
  ['-- @spec:SPEC-3', ['SPEC-3']],
  ['<!-- @spec: http://h/view/SPEC-5 (a) --> // @spec: SPEC-6', ['SPEC-5', 'SPEC-6']],
  ['// @spec: http://h/docs/DOC-1?page=2&highlight=SPEC-9', []],
  ['// spec: SPEC-1', []],
  ['// @SPEC: SPEC-1', []],
  ['// @spec: spec-1', []],
  ['// @spec: SPEC-', []],
  ['// see SPEC-1', []],
];

for (const [input, expected] of CASES) {
  test(`인식: ${input}`, () => {
    assert.deepEqual(
      findInLine(input).map((r) => r.specId),
      expected,
    );
  });
}

test('여러 줄 문서에서 줄 번호와 위치를 찾는다', () => {
  const refs = findSpecReferences('const a = 1;\r\n  // @spec: SPEC-2 (x)\n// none');
  // '  // @spec: SPEC-2 (x)' → '@'가 5번째, '@spec: SPEC-2'(13자) 끝은 18
  assert.deepEqual(refs, [{ specId: 'SPEC-2', line: 1, start: 5, end: 18 }]);
});
