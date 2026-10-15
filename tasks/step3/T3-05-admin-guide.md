# T3-05 관리자 화면 & GitLab 설정 가이드

- 우선순위: P0
- 의존: T3-03
- 상태: ✅ (빌드 확인. 실제 동작 확인은 사용자)

## 할 일
- [x] 관리자 API: 프로젝트 목록·등록(+전체 스캔)·재스캔
- [x] FE `/admin/gitlab` (ADMIN만 상단 메뉴 노출): 목록·상태·등록·재스캔
- [x] `gitlab-sync/README.md`: 토큰 발급, Webhook 등록, 환경변수, 확인 방법

## 완료 기준
- 관리자가 웹에서 프로젝트 등록·재스캔, 가이드대로 GitLab 설정 가능

## 작업 메모
- 관리자 API는 T3-03 커밋에 포함. FE `pages/admin-gitlab` (API도 이 화면 전용이라 page slice 안 `api.ts`)
- 스캔 중이면 5초마다 상태 자동 갱신
- `web/.env.example`에 `GITLAB_*` 항목 추가
