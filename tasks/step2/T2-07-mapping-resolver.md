# T2-07 매핑 파일 읽기 & 심볼 위치 찾기

- 우선순위: P0
- 의존: C-30~C-33, [`../spec-link-file-format.md`](../spec-link-file-format.md)
- 상태: ✅ (예시표 테스트 통과·빌드 확인. 실제 VS Code 동작은 T2-08과 함께 사용자 확인)

## 할 일
- [x] 언어별 선언 찾기 (순수 함수, `vscode` 의존 없음): `listDeclarations(lang, text) → [{symbol, line, kind}]`
  - Java / JS·TS / Python — 주석·문자열 지우기 → 범위 추적 → 선언 인식 (형식 문서 "위치 찾기 규칙")
  - Java 파라미터 타입 정규화
- [x] `resolveSymbol(lang, decls, symbol)` → `OK(line)` / `SYMBOL_NOT_FOUND` / `AMBIGUOUS`
- [x] 매핑 파일 읽기: 워크스페이스 폴더별 `.devpbara/{lang}[.{name}].json` → 항목 검증(`INVALID`, `LANGUAGE_MISMATCH`), 파일 오류 보고
- [x] 매핑 색인: 문서별 연결(`linksForDocument`, 열린 문서는 저장 안 된 내용 기준), 전체 연결(`resolveAll`, 트리·경고용)
- [x] 변경 감지: 폴더별 `.devpbara/*.json` 파일 감시. 문서 편집은 CodeLens 재요청으로 반영 (트리 갱신은 T2-08)
- [x] 테스트: 형식 문서 예시표 전부 (`node:test`, `src/test/mapping.test.ts` — 주석 테스트 포함 총 56개 통과)

## 완료 기준
- 예시표 테스트 통과, 빌드 성공

## 작업 메모
- 코드: `vscode-extension/src/mapping/` — `source.ts`(주석·문자열 지우기, 토큰), `javaDeclarations.ts`, `jsDeclarations.ts`, `pythonDeclarations.ts`, `declarations.ts`(목록·찾기·도구 표기 `symbolForMapping`·커서 근처 선언), `mappingFile.ts`(파일 이름·검증·연결 상태), `mappingIndex.ts`(VS Code 색인·감시)
- 예시표 샘플은 `src/test/fixtures/*.txt` (형식 문서 코드 블록과 같게 유지. `.ts`로 두면 tsc가 컴파일해서 `.txt`)
- 예시표 밖 확인(임시 스크립트): Java 제네릭 필드·`a > b` 초기값·static 블록·record·@interface·enum 필드, TS 익명 default·데코레이터 여러 줄·`#private`·static 블록·index signature·`declare module`·`namespace`·`const enum` — 의도대로
