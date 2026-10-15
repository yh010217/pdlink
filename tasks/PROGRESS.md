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

**다음 할 일**
- T1-01 착수

**블로커**
- T1-01: 없음 · T1-03: D-05 · T1-14: D-09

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
