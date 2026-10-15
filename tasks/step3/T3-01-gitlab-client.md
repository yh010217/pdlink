# T3-01 GitLab 설정 & API 클라이언트

- 우선순위: P0
- 의존: C-25
- 상태: ⚪

## 할 일
- [ ] 설정 `devpbara.gitlab.*` (URL, 토큰, Webhook 시크릿, 기본 브랜치, 파일 크기 상한) — 비어 있으면 서버는 뜨고 GitLab 기능만 비활성
- [ ] `GitLabClient` 인터페이스(외부 기술 DIP) + Spring `RestClient` 구현: 프로젝트 조회, compare, 프로젝트 blob 검색, 트리 목록, 파일 원문
- [ ] 파일 경로 인코딩(`/` → `%2F`), 페이지네이션, 404 → 없음 처리

## 완료 기준
- 설정만 채우면 GitLab API 호출 가능 (빌드 확인)

## 작업 메모
