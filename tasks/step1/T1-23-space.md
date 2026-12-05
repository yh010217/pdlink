# T1-23 Space 작성·조회와 SPEC 연결

- 우선순위: P1
- 의존: T1-04, C-47
- 상태: ✅ 구현·빌드 완료, 실제 사용 확인 대기

## 할 일
- [x] Space 제목·Markdown 본문과 명시적 SPEC 역할 저장 및 조회
- [x] Space 목록·작성·수정·딥링크와 기존 웹·IDE 임베드 SPEC의 역방향 링크 표시
- [x] 동시 편집 시 다른 편집 내용 덮어쓰기 방지

## 완료 기준
- 다른 문서의 SPEC을 본문에서 열고, 참고·구현 대상을 지정한 뒤 각 SPEC에서 관련 Space를 확인한다.

## 작업 메모
- V5가 초기 Markdown 스키마를 생성한다. 본문 저장 형식은 [T1-28](T1-28-space-block-review.md)에서 블록으로 전환한다. 일반 SPEC ID는 텍스트, 명시적 참조만 딥링크다(T1-25).
- [사용자 시나리오](../space-change-user-scenarios.md).
