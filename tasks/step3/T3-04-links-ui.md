# T3-04 연결된 코드 API & 뷰어 표시

- 우선순위: P0
- 의존: T3-03
- 상태: ✅ (빌드 확인. 실제 동작 확인은 사용자)

## 할 일
- [x] `GET /api/specs/{specId}/links`: 프로젝트 경로, 파일, 줄, 커밋, 줄 내용, GitLab 라인 URL
- [x] 뷰어 우측 패널에서 핀 선택 시 "연결된 코드 N곳" + 링크 (새 탭)

## 완료 기준
- 핀 선택 시 연결된 코드 목록 표시

## 작업 메모
- FE: `widgets/spec-side-panel/SpecCodeLinks` — 선택한 핀 아래 "연결된 코드 N곳"(파일:줄, 프로젝트·커밋), 클릭 시 GitLab 새 탭
- 링크는 스캔한 커밋에 고정된 URL (`/-/blob/{sha}/{path}#L{line}`) — 이후 코드가 바뀌어도 그 시점 줄을 가리킴
- 계약(`GET /api/specs/{id}`)은 그대로, 별도 API. Step 2 확장에 연결된 코드 표시는 MVP 이후
