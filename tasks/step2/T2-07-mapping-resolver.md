# T2-07 매핑 파일 읽기 & 심볼 위치 찾기

- 우선순위: P0
- 의존: C-30~C-32, [`../spec-link-file-format.md`](../spec-link-file-format.md)
- 상태: ⚪

## 할 일
- [ ] 언어별 선언 찾기 (순수 함수, `vscode` 의존 없음): `listDeclarations(lang, text) → [{symbol, line, kind}]`
  - Java / JS·TS / Python — 주석·문자열 지우기 → 범위 추적 → 선언 인식 (형식 문서 "위치 찾기 규칙")
  - Java 파라미터 타입 정규화
- [ ] `resolve(lang, text, symbol)` → `OK(line)` / `SYMBOL_NOT_FOUND` / `AMBIGUOUS`
- [ ] 매핑 파일 읽기: 워크스페이스 폴더별 `.devpbara/{lang}[.{name}].json` → 항목 검증(`INVALID`, `LANGUAGE_MISMATCH`), 파일 오류 보고
- [ ] 매핑 색인: 파일 경로 → 연결 목록 (편집기에 연 파일만 해석, 열린 문서는 저장 안 된 내용 기준)
- [ ] 변경 감지: `.devpbara/*.json` 파일 감시, 문서 편집 시 다시 해석(디바운스)
- [ ] 테스트: 형식 문서 예시표 전부 (`node:test`, J-2-12와 같은 방식)

## 완료 기준
- 예시표 테스트 통과, 빌드 성공

## 작업 메모
