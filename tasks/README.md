# 뎁피바라 (DEV-P-BARA) — 작업 관리

> 저장소/폴더명은 `pdlink` (초기 코드네임). 서비스명·화면 표기는 뎁피바라 / DEV-P-BARA (C-18)

기획서(이미지/PDF/PPT/Figma) 특정 영역에 고유 ID(`SPEC-xxx`)를 발급하고, 코드 주석과 양방향으로 연결하는 서비스.

> Step ↔ 코드 폴더: 1=`web/`, 2=`vscode-extension/`, 3=`gitlab-sync/`, 4=`intellij-plugin/` (각각 독립 프로젝트)
>
> 이 폴더는 작업 기록용. Claude Code에서는 `/task-flow` 스킬로 진행/기록한다. 새 세션 시작 시 **README → PROGRESS.md → DECISIONS.md → 진행 중 task** 순서로 읽고 이어서 작업한다.

구조 이해: [DB 관계·주요 시퀀스 다이어그램](diagrams/README.md) — 현재 구현과 후속 설계 구분.
보류 항목과 재검토 조건: [보류 및 후속 검토](DEFERRED.md) — MCP·Skill의 첫 검증 범위 포함.

## 전체 로드맵

| Step | 내용 | 상태 | 문서 |
|---|---|---|---|
| 1 | 코어 서버 + 기획자용 웹 뷰어 (문서 업로드, 세로 스크롤 뷰어, 영역 핀, ID 발급, 딥링크) | 🟡 구현 완료 (Figma import 제외) — 사용자 DB 생성·배포·팀 검증 남음 | [step1/](step1/00-overview.md) |
| 2 | VS Code Extension (`@spec` 주석 → CodeLens/호버/사이드패널) | 🟡 MVP 구현 완료 — VS Code 실제 동작 확인 남음 | [step2/](step2/00-overview.md) |
| 3 | GitLab 역방향 추적 (기획서 핀 → 연결된 코드 위치). 코드는 `web/`에 (J-3-01) | 🟡 MVP 구현 완료 — GitLab 실제 연동 확인 남음 | [step3/](step3/00-overview.md) |
| 4 | IntelliJ (JetBrains) Plugin — Step 2 기능 이식 (전 JetBrains IDE, 2025.2+) | 🟡 MVP 구현 완료 — 2025.2 기준 빌드·실제 IDE 동작 확인 남음 (T4-06) | [step4/](step4/00-overview.md) |

## Step 1 Task 목록

| ID | 작업 | 우선순위 | 상태 |
|---|---|---|---|
| [T1-01](step1/T1-01-project-setup.md) | 프로젝트 셋업 | P0 | ✅ |
| [T1-02](step1/T1-02-data-model.md) | 데이터 모델 & 저장소 | P0 | ✅ (DB 적용 미확인) |
| [T1-03](step1/T1-03-document-upload-api.md) | 문서 업로드 & 페이지 이미지화 API | P0 | ✅ |
| [T1-04](step1/T1-04-pin-api.md) | 핀(Spec) CRUD + ID 발급 API | P0 | ✅ (CORS는 Step 2) |
| [T1-05](step1/T1-05-document-list-ui.md) | 문서 목록 / 업로드 UI | P0 | ✅ |
| [T1-06](step1/T1-06-carousel-viewer.md) | 캐러셀 뷰어 | P0 | ✅ |
| [T1-07](step1/T1-07-box-drag-pin.md) | 영역 드래그 & 핀 생성 | P0 | ✅ |
| [T1-08](step1/T1-08-pin-list-edit.md) | 핀 목록 / 수정 / 삭제 UI | P1 | ✅ |
| [T1-09](step1/T1-09-copy-id-template.md) | ID 복사 / 주석 템플릿 복사 | P0 | ✅ |
| [T1-10](step1/T1-10-deeplink-highlight.md) | 딥링크 & 하이라이트 뷰 (SPEC 선택·링크 강조, C-50/51) | P0 | ✅ |
| [T1-11](step1/T1-11-embed-mode.md) | Embed(iframe) 모드 — Step 2 대비 | P2 | ✅ |
| [T1-12](step1/T1-12-ppt-figma-import.md) | PPT 변환 / Figma 링크 import | P2 | 🟡 PPTX ✅ / Figma 보류(D-12) |
| [T1-13](step1/T1-13-deploy-validation.md) | 배포 & 팀 검증 (Zero-Plugin 테스트) | P1 | 🟡 배포 구성 ✅ / 실제 배포·검증은 사용자 |
| [T1-14](step1/T1-14-jwt-auth.md) | 인증 (JWT access token) | P0 | ✅ |
| [T1-15](step1/T1-15-scroll-viewer-layout.md) | 뷰어 레이아웃 개편 (좌측 목차 + 세로 스크롤, C-35) | P1 | ✅ |
| [T1-16](step1/T1-16-design-tokens.md) | 디자인 시스템 적용 (DESIGN.md 컬러·CSS 토큰, C-36) | P1 | ✅ |
| [T1-17](step1/T1-17-sidebar-doc-list.md) | 앱 사이드바 + 문서 목록 개편 (전폭 코드 확인·공개 범위 아이콘·더보기 메뉴, C-37) | P1 | ✅ |
| [T1-18](step1/T1-18-document-access.md) | 접근 권한 (사용자·그룹 / 자원 계층 / 허용·거부) | P2 | ⚪ 보류 — 최종 마무리 단계 (C-41, D-13) |
| [T1-19](step1/T1-19-document-code-links-api.md) | 문서 단위 연결 코드 API | P2 | ⚪ 대기 |
| [T1-20](step1/T1-20-cloudoc-sso.md) | 클라우독 SSO 연동 검토·도입 준비 | P2 | ⚪ 보류 — 계획 작성, 회사 규격·정책 확인 대기 (D-14/15) |
| [T1-21](step1/T1-21-mcp-spec-tools.md) | Spring MCP — 문서 검색과 SPEC 생성 | P1 | ✅ 구현·빌드 완료, 실제 MCP 연결 확인 대기 |
| [T1-22](step1/T1-22-mcp-spec-skill.md) | 기획서에서 SPEC 만드는 Skill | P1 | 🟡 Skill 작성·변환 안내 반영 완료, 실제 클라이언트 검증 대기 |
| [T1-23](step1/T1-23-space.md) | Space 작성·조회와 SPEC 연결 | P1 | ✅ 구현·빌드 완료, 실제 확인 대기 |
| [T1-24](step1/T1-24-space-embed.md) | IDE 안에서 Space 읽기 | P1 | ✅ 구현·빌드 완료, 실제 IDE 확인 대기 |
| [T1-25](step1/T1-25-space-spec-preview.md) | Space의 명시적 SPEC 참조·Ctrl 미리보기 | P1 | ✅ 구현·빌드 완료, 실제 확인 대기 |
| [T1-26](step1/T1-26-mcp-space-workflow.md) | Space·변경 조회 MCP와 에이전트 Skill | P1 | ✅ 구현·빌드 완료, 실제 MCP 확인 대기 |
| [T1-27](step1/T1-27-space-favorites.md) | 자주 쓰는 Space 사이드바·계정별 별표 등록 | P1 | ✅ 구현·빌드 완료, 실제 사용 확인 대기 |
| [T1-28](step1/T1-28-space-block-review.md) | Space 블록 편집·SPEC 임베드·댓글 | P1 | ✅ 구현·빌드 완료, 실제 사용 확인 대기 |
| [T1-29](step1/T1-29-space-spec-picker.md) | 여러 기획서의 SPEC 선택 및 상단 DOC·SPEC 칩 | P1 | ✅ 구현·빌드 완료, 실제 UI 확인 대기 |
| [T1-31](step1/T1-31-async-document-upload.md) | 웹 신규 문서 업로드와 페이지 준비 분리 | P1 | ✅ 구현·빌드 완료, 실제 동작 확인 대기 |

## Step 2 Task 목록

| ID | 작업 | 우선순위 | 상태 |
|---|---|---|---|
| [T2-01](step2/T2-01-project-setup.md) | 프로젝트 셋업 & 패키징 | P0 | ✅ |
| [T2-02](step2/T2-02-comment-parser.md) | 주석 인식 | P0 | ✅ |
| [T2-03](step2/T2-03-auth-api.md) | 로그인 & API 클라이언트 & 캐시 | P0 | ✅ |
| [T2-04](step2/T2-04-codelens-hover.md) | CodeLens & 호버 | P0 | ✅ |
| [T2-05](step2/T2-05-spec-panel.md) | 스펙 패널 (embed Webview) | P0 | ✅ |
| [T2-06](step2/T2-06-hover-page-image.md) | 호버 페이지 이미지 표시 (큰 이미지 빈칸 문제) | P2 | ⚪ 보류 |
| [T2-07](step2/T2-07-mapping-resolver.md) | 매핑 파일 읽기 & 심볼 위치 찾기 | P0 | ✅ |
| [T2-08](step2/T2-08-mapping-ui.md) | 매핑 표시 & 연결 추가/삭제 | P0 | ✅ (실제 IDE 확인 남음) |
| [T2-09](step2/T2-09-comment-index.md) | 주석 파일 인덱스 자동 동기화 | P1 | ✅ (실제 IDE 확인 남음) |
| [T2-10](step2/T2-10-change-links.md) | 커밋·MR 연결과 로컬 변경 조회 | P1 | ✅ (실제 IDE 확인 남음) |

## Step 3 Task 목록

| ID | 작업 | 우선순위 | 상태 |
|---|---|---|---|
| [T3-01](step3/T3-01-gitlab-client.md) | GitLab 설정 & API 클라이언트 | P0 | ✅ |
| [T3-02](step3/T3-02-data-parser.md) | 데이터 모델 & 주석 파서 & 저장소 | P0 | ✅ |
| [T3-03](step3/T3-03-scan-webhook.md) | 스캔(전체/증분) & Webhook | P0 | ✅ |
| [T3-04](step3/T3-04-links-ui.md) | 연결된 코드 API & 뷰어 표시 | P0 | ✅ |
| [T3-05](step3/T3-05-admin-guide.md) | 관리자 화면 & GitLab 설정 가이드 | P1 | ✅ |
| [T3-06](step3/T3-06-mapping-scan.md) | 매핑 파일 스캔 & 연결 저장 (BE) — worktree | P0 | ⚪ |
| [T3-07](step3/T3-07-mapping-links-ui.md) | 연결된 코드에 매핑 표시 (FE) — worktree | P0 | ⚪ |
| [T3-08](step3/T3-08-comment-index-recovery.md) | 주석 인덱스 스캔 & 정합성 복구 (BE) | P1 | ⚪ 대기 (T3-06 BE 통합 후) |
| [T3-09](step3/T3-09-space-change-links.md) | Space·SPEC의 GitLab 커밋·MR 조회 | P1 | ✅ 구현·빌드 완료, 실제 연동 확인 대기 |

T3-06~08은 MCP·Skill의 기획서 → SPEC 흐름을 먼저 검증한 뒤 재검토한다([보류 항목](DEFERRED.md#이번에-미루는-항목), C-44).

## Step 4 Task 목록

| ID | 작업 | 우선순위 | 상태 |
|---|---|---|---|
| [T4-01](step4/T4-01-project-setup.md) | 프로젝트 셋업 & 패키징 | P0 | ✅ (2025.3.3 기준 빌드) |
| [T4-02](step4/T4-02-comment-parser.md) | 주석 인식 | P0 | ✅ |
| [T4-03](step4/T4-03-auth-api.md) | 설정·로그인 & API 클라이언트 & 캐시 | P0 | ✅ |
| [T4-04](step4/T4-04-code-vision-hover.md) | Code Vision & 호버 문서 | P0 | ✅ |
| [T4-05](step4/T4-05-spec-tool-window.md) | 스펙 Tool Window (JCEF embed) | P0 | ✅ |
| [T4-06](step4/T4-06-release-check.md) | 배포 전 확인 (2025.2 빌드 & 실제 IDE 동작) | P1 | ⚪ 보류 (사용자) |
| [T4-07](step4/T4-07-mapping-resolver.md) | 매핑 파일 읽기 & 심볼 위치 찾기 | P0 | ✅ (빌드 확인) |
| [T4-08](step4/T4-08-mapping-ui.md) | 매핑 표시 & 연결 추가/삭제 | P0 | ✅ (실제 IDE 확인 남음) |
| [T4-09](step4/T4-09-comment-index.md) | 주석 파일 인덱스 자동 동기화 | P1 | ⚪ 대기 |
| [T4-10](step4/T4-10-change-links.md) | 커밋·MR 연결과 로컬 변경 조회 | P1 | ✅ (실제 IDE 확인 남음) |

공통: 주석 포맷·인식 규칙·테스트 예시표 [`spec-comment-format.md`](spec-comment-format.md) — Step 1~4 모두 이 기준

## 매핑 파일 기능 (C-30~C-32) — Step 2/3/4 공통

코드 주석과 병행하는 두 번째 연결 방식: 저장소 `.devpbara/{언어}.json`에 "코드 심볼 ↔ SPEC" 매핑. 형식·규칙·예시표 [`spec-link-file-format.md`](spec-link-file-format.md)

| 영역 | Task | 작업 위치 |
|---|---|---|
| VS Code | T2-07 → T2-08 | main (이 저장소) |
| IntelliJ | T4-07 → T4-08 | main (이 저장소) |
| 웹 BE·FE (역방향) | T3-06 → T3-07 | **worktree `../pdlink-web-links`, 브랜치 `feature/spec-link-web`** (별도 채팅, 공통 문서 규칙 J-L-10) |

상태 표기: ⚪ 대기 · 🟡 진행 중 · ✅ 완료 · ⛔ 블록

## 주석 파일 인덱스와 정합성 복구 (C-39/40) — 후속 구현

공통 계약: [spec-comment-index-format.md](spec-comment-index-format.md).
IDE는 `.devpbara/comment-index.json`에 파일 경로만 관리하고, 서버는 줄 번호·커밋 SHA를 DB에 저장한다.
JSON 미등록 변경 파일도 분석하며 최초 발견·재시작 catch-up으로 누락을 보완한다.

| 영역 | Task | 진행 조건 |
|---|---|---|
| VS Code | T2-09 | 구현·빌드 완료, 실제 IDE 확인 남음 |
| IntelliJ | T4-09 | 공통 계약 기준으로 독립 진행 가능 |
| 웹 BE | T3-08 | T3-06 BE 통합 후. T3-07 FE·IDE 인덱스 완료는 필수 의존이 아님 |

기존 심볼 매핑의 형식과 다중 SPEC 연결은 유지한다. 서버는 GitLab JSON을 수정하거나 추가 커밋하지 않는다.

## Space·커밋·MR 연결

[사용자 시나리오와 `.devpbara/changes/` 파일 형식](space-change-user-scenarios.md). 진행 순서: T1-23 Space → T2-10·T4-10 IDE 로컬 연결 → T3-09 GitLab 조회·리뷰 표시 → T1-24 두 IDE의 읽기 전용 Space → T1-25 명시적 참조·미리보기 → T1-26 MCP·Skill 확장. 기존 주석 스캔 후속 작업(T3-06~08)과 독립적이다.

사이드바의 자주 쓰는 Space(T1-27)는 T1-23의 Space와 T1-17의 앱 사이드바를 사용한다.
Space 블록 편집·SPEC 카드·댓글(T1-28)은 T1-23~26의 작성·IDE 읽기·미리보기·MCP 흐름을 확장한다.
T1-28 이후 T1-29에서 기획서별 SPEC 선택과 원본 문서 탐색을 추가한다.

## 권장 진행 순서 (Step 1)

```
T1-01 → T1-02 → (T1-14, T1-03, T1-04 병행) → T1-05 → T1-06 → T1-07 → T1-09 → T1-10 → T1-08 → T1-13
                                                                            └ 이후: T1-11, T1-12, T1-15, T1-16, T1-17 (대기: T1-19)
```

**최종 단계로 보류:** T1-18 접근 권한은 다른 기능 구현·기본 동작 확인 뒤 진행한다(C-41).
사용자·그룹과 자원 계층별 허용/거부 방향은 [설계안](access-control-design.md)에 기록했으며, 일반적인 다음 작업 선정에서 제외한다.

**회사 확인 후 재개:** T1-20 클라우독 SSO는 [확장·도입 계획](sso-integration-plan.md)만 작성했다(C-42).
실제 연동 규격·계정 정책(D-14/15) 확인 후 구현 task를 영역별로 구체화하며, 현재 로컬 로그인은 유지한다.

**MCP·Skill 첫 검증:** [T1-21](step1/T1-21-mcp-spec-tools.md) → [T1-22](step1/T1-22-mcp-spec-skill.md). 검색 가능한 PDF에서 실제 에이전트가 SPEC을 만드는 흐름과 검색 품질을 확인한다(C-44/45).

**웹 신규 문서 업로드 분리:** [T1-31](step1/T1-31-async-document-upload.md)은 T1-03/05/12의 웹 업로드를 백그라운드 처리로 확장한다(C-58).

**MVP 완료 기준**: 이미지/PDF 올림 → 뷰어로 봄 → 박스 드래그로 핀 생성 → `SPEC-xxx` 복사 → 그 URL로 접속 시 해당 페이지 이동 + 박스 하이라이트.

## 파일 규칙

- `PROGRESS.md` — 날짜별 작업 로그. 작업 끝날 때마다 append.
- `DECISIONS.md` — 사용자 확정/미확정 결정 사항. 결정 바뀌면 여기 먼저 갱신.
- `JUDGMENTS.md` — 에이전트가 위임받아 스스로 정한 세부 판단 (task 개발 순서대로). 바꾸고 싶으면 ID로 지정.
- 각 task 파일 하단 `## 작업 메모`에 구현 중 알게 된 것, 남은 TODO 기록.
- task 상태 바뀌면 이 README 표도 같이 갱신.
