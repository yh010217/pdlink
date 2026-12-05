# T1-26 Space·변경 조회 MCP와 에이전트 Skill

- 우선순위: P1
- 의존: T1-21, T1-22, T1-23, T1-25, T3-09, C-49
- 상태: ✅ 구현·빌드 완료, 실제 MCP 클라이언트 확인 대기

## 할 일
- [x] MCP에 `get_spec`, `list_spaces`, `get_space`, `list_related_changes` 추가
- [x] `create_space`, `update_space`를 같은 인증·역할 검증·revision 규칙에 연결
- [x] `devpbara-spec` 갱신, `devpbara-space`와 `devpbara-change-links` 추가
- [x] 서버 도구 계약과 [사용자 시나리오](../space-change-user-scenarios.md) 문서 갱신

## 완료 기준
- 에이전트가 SPEC ID로 기획 내용·관련 Space·직접 연결 GitLab 변경을 구분해 설명하고, 명시적 참조가 담긴 Space 초안을 사용자의 저장 요청에 따라 반영한다. 이전 revision의 수정은 충돌 처리된다.

## 작업 메모
- 기존 `/api/mcp` 인증을 사용한다. 로컬 Git 이력과 `.devpbara/changes/` 쓰기는 저장소에 접근하는 클라이언트 Skill이 맡는다.
- [T1-28](T1-28-space-block-review.md) 이후 `update_space`는 기존 ID를 유지한 `blocks`로 수정하며, `get_space`의 `body`는 Markdown 내보내기용이다.
