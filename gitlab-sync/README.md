# gitlab-sync — Step 3: GitLab Webhook 역방향 추적

`develop` 브랜치 Push 시 `@spec-id` 주석 위치를 스캔해 서버 DB를 갱신한다. 기획자 웹에서 핀을 누르면 연결된 코드 목록과 GitLab 커밋/라인 링크를 보여준다.

- 계획: [`tasks/step3-gitlab-webhook.md`](../tasks/step3-gitlab-webhook.md)
- 의존: `web/` (스펙 조회 API, 연결 코드 저장/표시)
- 상태: 대기 (Step 2 이후 세부 기획)
