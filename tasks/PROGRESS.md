# 작업 로그

최신 항목이 위로. 형식: `## YYYY-MM-DD` → 한 일 / 다음 할 일 / 블로커.

---

## 2026-10-15

**한 일**
- 결정 확정: D-01 → C-07(React/Spring/MariaDB), C-08(로컬 디스크 저장소) · D-02 → C-09(JWT access token, Bearer) · D-03 → C-10 · D-04 → C-11 · D-07 → C-12
- 신규 결정 항목 D-09 (계정 생성 방식 / 인증 적용 범위) 추가
- 신규 task T1-14 인증(JWT) 추가, T1-01/02/03/04/13 문서에 결정 반영
- 추가 확정: C-13(`web/server`+`web/client`), C-14(Spring Boot 4.x/Java 21/Gradle/Flyway), C-15(Vite+React+TS+Router), C-16(FE FSD 경량 적용)

- D-10 → C-17: BE 아키텍처 가이드 수령, 에이전트용 요약 `.claude/rules/be-architecture.md` 작성, CLAUDE.md에 참조 추가

- C-18: 서비스명 뎁피바라 / DEV-P-BARA (저장소명 `pdlink` 유지) · D-11 → C-19: 패키지 `com.devpbara`

- 진행 권한 위임 받음 (저장소 폴더 밖 작업 시에만 멈춤) → CLAUDE.md 반영
- **T1-01 ✅**: `web/server` (Boot 4.1.1, `/api/health`, `LocalFileStorage`, DB 없이 기동하는 `nodb` 프로필) · `web/client` (Vite+React19+TS, FSD 골격, 라우팅, 헤더에 서버 상태 표시)
- 루트 `.gitignore`에 `.cache/` (에이전트용 Gradle/npm 캐시를 저장소 안에 둠)
- 사용자 요청: 테스트가 오래 걸리면 생략, **빌드 성공만 확인**하고 진행. API 호출 확인은 사용자가 직접

- **T1-02 ✅**: Flyway `V1__init_schema.sql`(users/documents/pages/specs + 시퀀스), `document`·`spec` 도메인/저장소, `local` 프로필 샘플 시드(PNG 포함)
- `tasks/JUDGMENTS.md` 신설 — 에이전트 판단 기록 (T1-01 소급 14건, T1-02 19건). task-flow 스킬·CLAUDE.md에 규칙 추가

**다음 할 일**
- (사용자) MariaDB DB 생성 → `local` 프로필 기동으로 V1 적용·시드 확인 (`web/server/README.md`)
- (사용자) `JUDGMENTS.md` 검토 — 특히 J-02-01(번호=PK), J-02-09(Asia/Seoul 고정)
- T1-04 핀 API → T1-03은 D-05, T1-14는 D-09 결정 후

**블로커**
- T1-03: D-05 · T1-14: D-09 · T1-02 DB 적용 확인: DB 미생성

---

## 2026-10-14

**한 일**
- git init (main), origin = https://github.com/yh010217/pdlink.git
- Step별 프로젝트 폴더 + README 생성: `web/`, `vscode-extension/`, `gitlab-sync/`, `intellij-plugin/`
- Step 4 (IntelliJ 플러그인, Step 3 이후) 추가 → `step4-intellij-plugin.md`
- 작업 흐름 스킬 `.claude/skills/task-flow/SKILL.md` 작성
- 전체 로드맵(Step 1~3) 정리, `tasks/` 폴더 생성
- Step 1을 T1-01 ~ T1-13으로 분리, 데이터 모델/API 초안 작성 (`step1/00-overview.md`)
- Step 2, 3은 참조용 개요만 작성

**다음 할 일**
- 사용자 평가 대기 → 기술 스택 확정되면 `DECISIONS.md` 갱신 후 T1-01 착수

**블로커**
- 기술 스택 미정 (D-01)
