# T4-02 주석 인식

- 우선순위: P0
- 의존: T4-01, C-23
- 상태: ✅

## 할 일
- [x] `SpecCommentParser` — 공통 정규식 `@spec(?:-id)?:\s*(?:\S*/view/)?(SPEC-\d+)`, 한 줄 여러 개, 줄 번호·위치(문서 offset)
- [x] IntelliJ API 의존 없는 순수 Java (단위 테스트 가능)
- [x] 테스트: `tasks/spec-comment-format.md` 예시표 그대로 (JUnit 5)

## 완료 기준
- 공통 예시표 테스트 통과 (Step 2/3와 같은 인식 결과)

## 작업 메모
- 테스트 14개 통과 (예시표 12 + 여러 줄 offset + 커서 위치 찾기)
- `findInText`는 문서 전체 offset을 돌려줌 (Code Vision 범위), `findAt`은 커서/마우스 위치의 참조 (호버 문서)
- `@spec`이 없는 줄은 정규식 검사 생략 (Step 2와 같음)
