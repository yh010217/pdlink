# T2-02 주석 인식

- 우선순위: P0
- 의존: T2-01, C-23
- 상태: ✅ (빌드 확인. 실제 VS Code 동작 확인은 사용자)

## 할 일
- [x] 정규식 `@spec(?:-id)?:\s*(?:\S*/view/)?(SPEC-\d+)` 로 문서 전체에서 `{specId, line, range}` 추출
- [x] [`../spec-comment-format.md`](../spec-comment-format.md) 예시표를 테스트로 (`npm test`)
- [x] 큰 파일 보호: 일정 크기 이상 문서는 건너뜀

## 완료 기준
- 예시표 전부 통과 (빌드 시 컴파일되는 테스트 코드)

## 작업 메모
- `npm test` 13개 통과 (예시표 12 + 위치 계산 1). 2만 줄 넘는 파일은 CodeLens 생략
