# T3-01 GitLab 설정 & API 클라이언트

- 우선순위: P0
- 의존: C-25
- 상태: ✅ (빌드 확인. 실제 GitLab 연동 확인은 사용자)

## 할 일
- [x] 설정 `devpbara.gitlab.*` (URL, 토큰, Webhook 시크릿, 기본 브랜치, 파일 크기 상한) — 비어 있으면 서버는 뜨고 GitLab 기능만 비활성
- [x] `GitLabClient` 인터페이스(외부 기술 DIP) + Spring `RestClient` 구현: 프로젝트 조회, compare, 프로젝트 blob 검색, 트리 목록, 파일 원문
- [x] 파일 경로 인코딩(`/` → `%2F`), 페이지네이션, 404 → 없음 처리

## 완료 기준
- 설정만 채우면 GitLab API 호출 가능 (빌드 확인)

## 작업 메모
- `infrastructure/gitlab`: `GitLabClient`(I/F) + `RestGitLabClient`(RestClient, `PRIVATE-TOKEN` 헤더, 연결 10초·읽기 60초)
- 경로 변수는 `/`까지 인코딩(VALUES_ONLY) — GitLab 파일 API 규칙
- 설정이 비면 클라이언트를 만들지 않음 → 서버는 정상 기동, GitLab 기능 호출 시 503 `GITLAB_NOT_CONFIGURED`
