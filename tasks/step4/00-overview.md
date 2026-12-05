# Step 4 — IntelliJ (JetBrains) Plugin (코드 → 기획서)

> 2026-10-15 사용자 결정 C-26~C-29 (전 JetBrains IDE, 2025.2+, zip 배포, Java 21). 세부는 Step 2 MVP를 그대로 이식 — 판단 근거는 `tasks/JUDGMENTS.md` Step 4 섹션.

## 목표
Step 2(VS Code)와 같은 경험을 JetBrains IDE에서: 코드의 `@spec` 주석([`../spec-comment-format.md`](../spec-comment-format.md)) 위에 스펙 이름을 보여주고, 클릭하면 Tool Window에 기획서 페이지(박스 하이라이트)를 띄운다.

## 범위

**포함 (MVP)** — Step 2와 1:1 대응

| VS Code (Step 2) | IntelliJ (Step 4) |
|---|---|
| 설정 `devpbara.serverUrl` 등 | Settings › Tools › DEV-P-BARA (서버 주소, 인레이 표시, 이미지 표시) |
| 로그인/로그아웃 명령, SecretStorage | Tools › DEV-P-BARA 메뉴 액션, **PasswordSafe**(OS 자격 증명 저장소) |
| CodeLens `SPEC-104 · 이름` | **Code Vision**(줄 위 표시) — 클릭 → Tool Window |
| 호버 (이름·설명·문서·이미지·링크) | **Quick Documentation**(마우스 호버 / Ctrl+Q) |
| Webview 패널 + iframe embed | **Tool Window + JCEF** 안 iframe embed (같은 postMessage 규약) |
| 조회 캐시 5분, 새로고침 명령 | 같음 |

**제외 (MVP 이후)** — Step 2와 같음
- 영역 크롭 미리보기, 주석 자동 삽입, 마켓플레이스 배포
- Step 3 "연결된 코드" IDE 표시 (웹 핀 패널에서 확인)

## 의존 (Step 1)
- `POST /api/auth/login`, `GET /api/specs/{specId}` 계약 (C-04)
- embed 화면 `/embed/view/{specId}` + postMessage 규약 (`web/client/src/shared/lib/embedBridge.ts`)
- 서버 CSP `frame-ancestors 'self' …` — JCEF 안 호스트 페이지를 **서버 주소로 가장해 로컬 응답**하므로 `'self'`로 통과 (J-4-05-01). **web 수정 없음**

## 구조
`intellij-plugin/` — Java 21, Gradle(Groovy DSL) + IntelliJ Platform Gradle Plugin 2.19.0, 패키지 `com.devpbara.intellij`, 런타임 의존성 gson 1개. `buildPlugin` → `build/distributions/devpbara-intellij-*.zip`. 패키지 구성·빌드 방법은 `intellij-plugin/README.md`

## Task

| ID | 작업 | 우선순위 | 상태 |
|---|---|---|---|
| [T4-01](T4-01-project-setup.md) | 프로젝트 셋업 & 패키징 | P0 | ✅ |
| [T4-02](T4-02-comment-parser.md) | 주석 인식 | P0 | ✅ |
| [T4-03](T4-03-auth-api.md) | 설정·로그인 & API 클라이언트 & 캐시 | P0 | ✅ |
| [T4-04](T4-04-code-vision-hover.md) | Code Vision & 호버 문서 | P0 | ✅ |
| [T4-05](T4-05-spec-tool-window.md) | 스펙 Tool Window (JCEF embed) | P0 | ✅ |
| [T4-06](T4-06-release-check.md) | 배포 전 확인 (2025.2 빌드 & 실제 IDE 동작) | P1 | ⚪ 보류 (사용자) |
| [T4-07](T4-07-mapping-resolver.md) | 매핑 파일 읽기 & 심볼 위치 찾기 | P0 | ✅ (빌드 확인) |
| [T4-08](T4-08-mapping-ui.md) | 매핑 표시 & 연결 추가/삭제 | P0 | ✅ (실제 IDE 확인 남음) |
| [T4-09](T4-09-comment-index.md) | 주석 파일 인덱스 자동 동기화 | P1 | ⚪ 대기 |
| [T4-10](T4-10-change-links.md) | 커밋·MR 연결과 로컬 변경 조회 | P1 | ✅ (실제 IDE 확인 남음) |

[T1-24](../step1/T1-24-space-embed.md): 관련 Space를 기존 SPEC Tool Window에서 읽고, Space에 연결된 로컬 변경을 같은 패널에서 확인한다.

진행 순서: T4-01 → T4-02 → T4-03 → T4-04 → T4-05 → (배포 전) T4-06 · 매핑 파일(C-30): T4-07 → T4-08

후속: T4-09 — 소스 저장 시 [주석 파일 인덱스](../spec-comment-index-format.md) 자동 갱신(C-39/40).
기존 주석·심볼 매핑과 병행하며 서버 T3-08과 독립 진행 가능하다. 현재 메서드명 호버의 다중 매핑 표시는 미구현이다.

> ⚠ 현재 빌드 확인은 **IntelliJ IDEA 2025.3.3 기준**만. 최소 지원 버전 2025.2 기준 빌드(약 1GB 다운로드)는 사용자 요청으로 건너뜀 → T4-06, 절차는 `intellij-plugin/README.md` "배포 전 확인"

## 완료 기준 (DoD)

후속 SSO 검토: [T1-20](../step1/T1-20-cloudoc-sso.md). JCEF 안 공급자 로그인 대신 시스템 브라우저와 IDE 사이의 1회용 전달을 검토한다. 기존 PasswordSafe·embed 토큰 전달은 재사용할 수 있다.

- [ ] zip 설치 → 로그인 → `@spec` 주석 위에 `SPEC-n · 이름` 표시, 호버/Ctrl+Q에 이름·설명·이미지
- [ ] 표시 클릭 → Tool Window에 해당 페이지 + 박스 하이라이트
- [ ] 서버 주소만 바꿔 개발(5173)/배포(8085) 서버 모두 사용 가능
- [ ] IntelliJ IDEA 외 JetBrains IDE(예: WebStorm)에서도 설치·동작
