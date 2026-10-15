/**
 * tasks/spec-link-file-format.md 예시표 (공통 테스트 벡터 — 서버·IntelliJ도 같은 표). 실행: npm test
 * 샘플 소스는 fixtures/*.txt (형식 문서의 코드 블록과 같게 유지)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { listDeclarations, resolveSymbol, symbolForMapping } from '../mapping/declarations';
import { normalizeJavaParams } from '../mapping/javaDeclarations';
import { mappingFileLanguage, parseMappingFile, resolveLink } from '../mapping/mappingFile';
import { SourceLanguage } from '../mapping/types';

const fixture = (name: string) =>
  readFileSync(join(__dirname, '..', '..', 'src', 'test', 'fixtures', name), 'utf8').replace(/\r\n/g, '\n');

const JAVA = fixture('OrderService.java.txt');
const TS = fixture('order.ts.txt');
const PY = fixture('order.py.txt');

function declared(language: SourceLanguage, text: string): Array<[string, number]> {
  return listDeclarations(language, text).map((d) => [d.symbol, d.line]);
}

function find(language: SourceLanguage, text: string, symbol: string): number | string {
  const result = resolveSymbol(language, listDeclarations(language, text), symbol);
  return result.status === 'OK' ? result.line : result.status;
}

// ---------- Java ----------

test('Java 선언 목록', () => {
  assert.deepEqual(declared('java', JAVA), [
    ['OrderService', 6],
    ['OrderService#MSG', 7],
    ['OrderService#limit', 8],
    ['OrderService#OrderService(int)', 10],
    ['OrderService#applyCoupon(Order, Coupon)', 15],
    ['OrderService#applyCoupon(Order, List)', 20],
    ['OrderService#group(List, int...)', 24],
    ['OrderService.Policy', 28],
    ['OrderService.Policy#allows(Order)', 29],
    ['OrderService.Kind', 32],
    ['OrderService.Kind#A', 33],
    ['OrderService.Kind#B', 34],
    ['OrderService.Kind#Kind(int)', 35],
    ['OrderService#run()', 38],
  ]);
});

const JAVA_FIND: Array<[string, number | string]> = [
  ['OrderService#applyCoupon(Order, Coupon)', 15],
  ['OrderService#applyCoupon(Order,List<Coupon>)', 20],
  ['OrderService#applyCoupon', 'AMBIGUOUS'],
  ['OrderService#group', 24],
  ['OrderService#group(List)', 'SYMBOL_NOT_FOUND'],
  ['OrderService#OrderService', 10],
  ['OrderService#limit', 8],
  ['OrderService#MSG', 7],
  ['OrderService.Kind#B', 34],
  ['OrderService.Kind#size()', 'SYMBOL_NOT_FOUND'],
  ['OrderService#compute(int)', 'SYMBOL_NOT_FOUND'],
  ['OrderService#fake()', 'SYMBOL_NOT_FOUND'],
  ['Policy', 'SYMBOL_NOT_FOUND'],
];

for (const [symbol, expected] of JAVA_FIND) {
  test(`Java 찾기: ${symbol} → ${expected}`, () => {
    assert.equal(find('java', JAVA, symbol), expected);
  });
}

test('Java 도구 표기 (괄호 생략 우선)', () => {
  const decls = listDeclarations('java', JAVA);
  const at = (line: number) => symbolForMapping('java', decls, decls.find((d) => d.line === line)!);
  assert.equal(at(15), 'OrderService#applyCoupon(Order, Coupon)');
  assert.equal(at(24), 'OrderService#group');
  assert.equal(at(10), 'OrderService#OrderService');
  assert.equal(at(8), 'OrderService#limit');
});

test('Java 파라미터 정규화', () => {
  assert.equal(normalizeJavaParams('@NonNull final java.util.Map<String, List<Long>> m'), 'Map');
  assert.equal(normalizeJavaParams('String args[]'), 'String[]');
  assert.equal(normalizeJavaParams('int... xs'), 'int...');
  assert.equal(normalizeJavaParams('Order,List<Coupon>'), 'Order, List');
  assert.equal(normalizeJavaParams(''), '');
});

// ---------- TS / JS ----------

const TS_DECLS: Array<[string, number]> = [
  ['MAX', 4],
  ['label', 5],
  ['applyCoupon', 7],
  ['useCoupon', 12],
  ['OrderService', 16],
  ['OrderService.limit', 17],
  ['OrderService.constructor', 18],
  ['OrderService.create', 19],
  ['OrderService.apply', 20],
  ['OrderService.handle', 24],
  ['OrderService.size', 25],
  ['OrderService.size', 26],
  ['Coupon', 29],
  ['Id', 30],
  ['overload', 31],
  ['overload', 32],
  ['overload', 33],
];

test('TS 선언 목록', () => {
  assert.deepEqual(declared('ts', TS), TS_DECLS);
});

test('JS도 같은 결과', () => {
  assert.deepEqual(declared('js', TS), TS_DECLS);
});

const TS_FIND: Array<[string, number | string]> = [
  ['OrderService.size', 25],
  ['overload', 31],
  ['inner', 'SYMBOL_NOT_FOUND'],
  ['fake', 'SYMBOL_NOT_FOUND'],
  ['Fake', 'SYMBOL_NOT_FOUND'],
  ['OrderService.compute', 'SYMBOL_NOT_FOUND'],
  ['Coupon.id', 'SYMBOL_NOT_FOUND'],
];

for (const [symbol, expected] of TS_FIND) {
  test(`TS 찾기: ${symbol} → ${expected}`, () => {
    assert.equal(find('ts', TS, symbol), expected);
  });
}

// ---------- Python ----------

test('Python 선언 목록', () => {
  assert.deepEqual(declared('python', PY), [
    ['DOC', 5],
    ['MAX_COUPON_COUNT', 8],
    ['apply_coupon', 11],
    ['Alias', 18],
    ['fetch', 20],
    ['OrderService', 23],
    ['OrderService.limit', 24],
    ['OrderService.__init__', 26],
    ['OrderService.create', 30],
    ['OrderService.Policy', 33],
    ['OrderService.Policy.allows', 34],
    ['apply_coupon', 37],
  ]);
});

const PY_FIND: Array<[string, number | string]> = [
  ['apply_coupon', 11],
  ['OrderService.create', 30],
  ['MAX_COUPON_COUNT', 8],
  ['Alias', 18],
  ['OrderService.limit', 24],
  ['inner', 'SYMBOL_NOT_FOUND'],
  ['total', 'SYMBOL_NOT_FOUND'],
  ['a', 'SYMBOL_NOT_FOUND'],
  ['OrderService.count', 'SYMBOL_NOT_FOUND'],
  ['fake', 'SYMBOL_NOT_FOUND'],
  ['fake2', 'SYMBOL_NOT_FOUND'],
];

for (const [symbol, expected] of PY_FIND) {
  test(`Python 찾기: ${symbol} → ${expected}`, () => {
    assert.equal(find('python', PY, symbol), expected);
  });
}

// ---------- 매핑 파일 단위 ----------

test('매핑 파일 이름 → 언어', () => {
  assert.equal(mappingFileLanguage('java.json'), 'java');
  assert.equal(mappingFileLanguage('java.order.json'), 'java');
  assert.equal(mappingFileLanguage('ts.admin.json'), 'ts');
  assert.equal(mappingFileLanguage('python.json'), 'python');
  assert.equal(mappingFileLanguage('notes.md'), undefined);
  assert.equal(mappingFileLanguage('kotlin.json'), undefined);
  assert.equal(mappingFileLanguage('javascript.json'), undefined);
});

test('언어와 확장자가 다르면 LANGUAGE_MISMATCH', () => {
  const parsed = parseMappingFile('java', JSON.stringify({ links: [{ spec: 'SPEC-1', file: 'src/app.ts' }] }));
  assert.deepEqual(resolveLink('java', parsed.links[0], 'x'), { status: 'LANGUAGE_MISMATCH' });
});

test('잘못된 항목은 그 항목만 INVALID', () => {
  const parsed = parseMappingFile(
    'java',
    JSON.stringify({
      version: 1,
      links: [
        { spec: 'spec-1', file: 'A.java' },
        { spec: 'SPEC-2' },
        { spec: 'SPEC-3', file: './src/A.java', symbol: 'A' },
      ],
    }),
  );
  assert.deepEqual(parsed.invalid.map((x) => x.index), [0, 1]);
  assert.equal(parsed.links.length, 1);
  assert.equal(parsed.links[0].file, 'src/A.java');
  assert.equal(parsed.error, undefined);
});

test('JSON 문법 오류는 파일 전체 오류', () => {
  const parsed = parseMappingFile('java', '{ "links": [ ');
  assert.ok(parsed.error);
  assert.equal(parsed.links.length, 0);
});

test('symbol 생략 = 파일 단위(1번 줄), 파일 없으면 FILE_NOT_FOUND', () => {
  const parsed = parseMappingFile('java', JSON.stringify({ links: [{ spec: 'SPEC-1', file: 'A.java' }] }));
  assert.deepEqual(resolveLink('java', parsed.links[0], JAVA), { status: 'OK', line: 1 });
  assert.deepEqual(resolveLink('java', parsed.links[0], undefined), { status: 'FILE_NOT_FOUND' });
});

test('같은 (spec, file, symbol)은 하나로', () => {
  const link = { spec: 'SPEC-1', file: 'A.java', symbol: 'A' };
  const parsed = parseMappingFile('java', JSON.stringify({ links: [link, link] }));
  assert.equal(parsed.links.length, 1);
});
