# 뎁피바라 (DEV-P-BARA)

> 저장소/폴더명은 `pdlink` (초기 코드네임)

기획서(이미지/PDF/PPT/Figma) 특정 영역에 고유 ID(`SPEC-xxx`)를 발급하고, 코드 주석과 양방향으로 연결하는 서비스.

## 저장소 구조

| 폴더 | Step | 내용 | 상태 |
|---|---|---|---|
| [`web/`](web/) | 1 | 코어 서버 + 기획자용 웹 뷰어 (문서 업로드, 캐러셀, 영역 핀, ID 발급, 딥링크) | 계획 완료 |
| [`vscode-extension/`](vscode-extension/) | 2 | VS Code Extension (`@spec-id` 주석 → CodeLens/호버/사이드패널) | 대기 |
| [`gitlab-sync/`](gitlab-sync/) | 3 | GitLab Webhook 역방향 추적 (핀 → 연결된 코드 위치) | 대기 |
| [`intellij-plugin/`](intellij-plugin/) | 4 | IntelliJ(JetBrains) Plugin — Step 2 기능 이식 | 대기 |
| [`tasks/`](tasks/) | - | 작업 계획 / 진행 로그 / 결정 사항 | - |

각 Step은 독립 프로젝트로 빌드/배포한다. 공통 계약은 `GET /api/specs/{specId}` 응답 JSON과 주석 포맷 (`tasks/step1/00-overview.md`, `tasks/DECISIONS.md`).

## 작업 방식

`tasks/` 문서를 기준으로 진행한다. Claude Code에서는 `/task-flow` 스킬로 "다음 작업 이어서 하기 / 작업 마무리 기록"을 수행한다.
