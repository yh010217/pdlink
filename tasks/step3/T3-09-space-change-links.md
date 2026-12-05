# T3-09 GitLab 커밋·MR 연결 조회

- 우선순위: P1
- 의존: T3-01, T3-05, T1-23, C-47
- 상태: ✅ 구현·빌드 완료, 실제 GitLab 연동 확인 대기

## 할 일
- [x] 등록된 대상 브랜치와 열린 MR에서 `.devpbara/changes/` 조회
- [x] MR 상태와 연결의 대상 브랜치 반영 여부 표시
- [x] Space·SPEC에서 관련 변경을 구분해 표시하고 GitLab diff로 이동

## 완료 기준
- MR 브랜치에 MR 및 커밋 연결 파일을 푸시하면 리뷰 중에도 확인할 수 있고, 대상 브랜치 반영 여부와 MR 상태를 따로 본다.

## 작업 메모
- `GET /api/gitlab/changes?target=SPEC-n` 또는 `?target=SPACE-<UUID>`. 기존 주석 스캔과 독립적이며 별도 웹훅 추가가 필요 없다.
- [파일 형식과 사용자 시나리오](../space-change-user-scenarios.md).
