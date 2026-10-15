# Step 3 — GitLab 역방향 추적

> **세부 기획·task로 분리됨 (2026-10-15, C-25)** → [`step3/00-overview.md`](step3/00-overview.md). 설정 가이드: [`../gitlab-sync/README.md`](../gitlab-sync/README.md). 이 파일은 초기 개요 기록용.

## 초기 개요 (참고)
`develop` 브랜치 Push 시 프로젝트 내 `@spec` 주석 위치를 스캔해 서버 DB 갱신. 기획자 웹에서 핀 클릭 시 연결된 코드 목록과 GitLab 커밋/라인 링크 표시.

## MVP 이후 후보
- 존재하지 않는/삭제된 SPEC 참조 알림 (관리자 목록, MR 코멘트)
- 대상 브랜치 여러 개 (develop + main 등), MR 브랜치
- VS Code·IntelliJ에서 "이 스펙이 쓰인 다른 곳" 표시 (`GET /api/specs/{id}/links` 재사용)
- 스캔 대기열 영속화 (현재 메모리 — 재시작 시 대기 작업 유실, 다음 Push에서 따라잡음)
