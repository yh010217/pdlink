# 뎁피바라 (DEV-P-BARA)

> 저장소/폴더명은 `pdlink` (초기 코드네임)

기획서(이미지/PDF/PPT/Figma) 특정 영역에 고유 ID(`SPEC-xxx`)를 발급하고, 코드 주석과 양방향으로 연결하는 서비스.

## 저장소 구조

| 폴더 | Step | 내용 | 상태 |
|---|---|---|---|
| [`web/`](web/) | 1 (+3) | 코어 서버 + 기획자용 웹 뷰어 (문서 업로드, 세로 스크롤 뷰어, 영역 핀, ID 발급, 딥링크). Step 3 GitLab 연동 코드도 여기 | MVP 구현 |
| [`vscode-extension/`](vscode-extension/) | 2 | VS Code Extension (`@spec` 주석 → CodeLens/호버/사이드패널) | MVP 구현 |
| [`gitlab-sync/`](gitlab-sync/) | 3 | GitLab 역방향 추적 (핀 → 연결된 코드 위치) — **설정 가이드** (코드는 `web/`) | MVP 구현 |
| [`intellij-plugin/`](intellij-plugin/) | 4 | JetBrains IDE Plugin (전 JetBrains IDE, 2025.2+) — Step 2 기능 이식 (Code Vision/호버/Tool Window) | MVP 구현 (배포 전 확인 남음) |
| [`tasks/`](tasks/) | - | 작업 계획 / 진행 로그 / 결정 사항 | - |

각 Step은 독립 프로젝트로 빌드/배포한다. 공통 계약은 `GET /api/specs/{specId}` 응답 JSON과 주석 포맷 (`tasks/step1/00-overview.md`, `tasks/DECISIONS.md`).

## 구조와 주요 흐름

[다이어그램 목차](tasks/diagrams/README.md)에서 DB 관계, 웹·IDE 시퀀스, GitLab 스캔과 주석 인덱스 복구 설계를 볼 수 있다.
현재 구현과 후속 설계를 구분해 표시한다.

[MCP 연결 가이드](web/server/README.md#mcp와-skill-t1-2122)와 에이전트 Skill: [기획서에서 SPEC 찾기·만들기](skills/devpbara-spec/SKILL.md), [Space 작성·조회](skills/devpbara-space/SKILL.md), [커밋·MR 연결](skills/devpbara-change-links/SKILL.md).

## 작업 방식

`tasks/` 문서를 기준으로 진행한다. Claude Code에서는 `/task-flow` 스킬로 "다음 작업 이어서 하기 / 작업 마무리 기록"을 수행한다.
