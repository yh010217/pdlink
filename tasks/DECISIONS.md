# 결정 사항

## 확정

| ID | 결정 | 이유 |
|---|---|---|
| C-01 | 핀 좌표는 `0.0~1.0` 정규화 비율(`x1,y1,x2,y2`)로 저장 | 해상도/렌더링 환경과 무관하게 위치 고정 |
| C-02 | Step 1(웹)부터 구축, 익스텐션은 그 API/웹뷰 재사용 | 플러그인 없이도 URL Ctrl+클릭으로 워크플로우 검증 가능 |
| C-03 | Spec ID 형식 `SPEC-{숫자}`, **전역 유일**(문서별 아님) | 코드 주석에 ID만 적어도 어떤 문서인지 역추적 가능해야 함 |
| C-04 | 핀 메타데이터 API 응답은 `step1/00-overview.md`의 JSON 스키마를 따름 | Step 2 호버, Step 3 스캐너가 동일 계약 사용 |
| C-05 | 모노레포, Step별 독립 프로젝트 폴더: `web/`, `vscode-extension/`, `gitlab-sync/`, `intellij-plugin/` | Step마다 런타임/배포 방식이 다름 |
| C-06 | IntelliJ 플러그인은 Step 4로, Step 3 완료 후 진행 | 팀이 IntelliJ도 사용. VS Code로 먼저 검증 후 이식 |
| C-07 | (D-01) 기술 스택: **FE React / BE Spring / DB MariaDB** | 사용자 결정. DB는 아직 미생성 → T1-01에서 DB 연결 테스트는 하지 않음 |
| C-08 | (D-01) 파일 저장소: **서버 로컬 디스크**. 개발 중엔 Windows 로컬, 배포 시 Linux 서버 디스크. 루트 경로는 설정값(환경변수)으로 주입 | 별도 오브젝트 스토리지 없이 단순하게. OS 경로 차이는 설정으로 흡수 (경로 하드코딩 금지) |
| C-09 | (D-02) 인증: **JWT access token**, `Authorization: Bearer <accessToken>` 헤더로 전송. 현재 refresh token 없음 | 사용자 결정. **추후 refresh token 도입 예정** → 토큰 발급/검증 구조를 단일 토큰 전제로 굳히지 말 것 (발급 응답 필드·서비스 분리 등 확장 여지 유지) |
| C-10 | (D-03) 문서 개정: MVP는 **페이지 추가만 허용**, 페이지 교체/재정렬/삭제 불가 | 기존 핀 `pageNumber` 깨짐 방지. 버전 관리는 MVP 이후 |
| C-11 | (D-04) 핀 삭제: **soft delete**(`deleted_at`) + "삭제된 스펙" 표시, `SPEC-n` 재사용 금지 | 코드 주석이 삭제된 ID를 참조할 수 있음 |
| C-12 | (D-07) 프로젝트/워크스페이스: MVP에서는 사용 안 함, `project_id` 컬럼 자리만 확보 | Step 3 GitLab 프로젝트 매핑 대비 |
| C-13 | `web/` 구성: `web/server`(Spring) + `web/client`(React) 분리 | FE/BE 빌드·실행 독립 |
| C-14 | BE: **Spring Boot 4.x**, Java 21, Gradle, 마이그레이션 Flyway | 사용자 결정(Boot 4.x). Java 21은 로컬 설치 버전 |
| C-15 | FE: Vite + React + TypeScript + React Router | 사용자 결정 |
| C-16 | FE 아키텍처: **FSD(Feature-Sliced Design)**, 가독성 우선의 경량 적용 | 사용자가 직접 수정할 예정 → 구조는 명확하되 빈 폴더·과한 분할 지양. 규칙은 `step1/T1-01-project-setup.md` 메모 참고 |
| C-17 | (D-10) BE 아키텍처: **도메인 중심 실용 계층형** — 도메인별 패키지(controller/service/domain/repository/mapper/dto), Domain↔JPA Entity 분리, Repository 인터페이스, 외부 기술 DIP | 사용자 가이드(`BE architecture guide.md`). 에이전트용 요약 `.claude/rules/be-architecture.md` |
| C-18 | 서비스명 **뎁피바라 / DEV-P-BARA**. 저장소·폴더명 `pdlink`는 유지 | 사용자 결정. 폴더/remote 변경은 비용 대비 이점 없음 |
| C-19 | (D-11) 코드 식별자 `devpbara`: Java 베이스 패키지 `com.devpbara`, Gradle `devpbara-server`, FE 패키지 `devpbara-client` | Java 패키지는 하이픈 불가 → 소문자 붙여쓰기. 도메인 매핑은 `.claude/rules/be-architecture.md` §7 초안대로 진행, 구현하며 조정 |
| C-20 | (D-05) PDF → 이미지 변환은 **서버**에서 (Apache PDFBox) | 사용자 결정. 결과 일관성, 업로드 경로(웹/익스텐션 등)와 무관하게 동일 처리 |
| C-21 | (D-09a) 계정: **자체 회원가입**. 회원은 **관리자 승인 구조**(대기/승인 상태)를 갖되, **현재는 승인 여부로 차별하지 않음** — 가입 즉시 사용 가능("조용히 회원가입") | 사용자 결정. 사내망 전용. 승인 강제는 추후 설정 전환으로 켬 |
| C-22 | (D-09b) **모든 API·화면은 로그인 필요** (헬스체크·회원가입·로그인 제외). 딥링크 `/view/SPEC-n`도 로그인 후 이동 | 사용자 결정. 기획서는 보안 자료. Step 2 익스텐션은 토큰을 들고 호출해야 함 |
| C-23 | (D-06) 주석 템플릿: **`// @spec: {base}/view/SPEC-n ({name})`** (잠정 포맷 그대로 확정). 주석 기호 선택 옵션 없음 | 사용자 결정. Step 2/3 파서 정규식 `@spec(?:-id)?:\s*(?:\S*/view/)?(SPEC-\d+)` 기준 |
| C-24 | (D-08) 배포: 당분간 **사용자 Windows PC 로컬 실행**. 도메인 미정 → 배포 구성은 에이전트 판단(JUDGMENTS T1-13), 실제 배포·테스트는 마지막에 사용자가 | 사용자 결정. 추후 Linux 서버(C-08) 이전 가능하게 OS 의존 없이 |
| C-25 | Step 3: **서버가 GitLab API로 파일을 읽어** 주석을 스캔 (CI에서 스캔해 보내는 방식 아님) | 사용자 결정. 세부(코드 위치·트리거 등)는 JUDGMENTS Step 3 |
| C-26 | Step 4 지원 IDE: **전 JetBrains IDE** (`com.intellij.modules.platform`만 의존) | 사용자 결정. 주석 인식이 정규식 기반이라 언어 PSI 불필요 → IDEA·WebStorm·PyCharm 등 공통 |
| C-27 | Step 4 최소 지원 버전: **2025.2** (since-build 252, 상한 없음) | 사용자 결정. 팀 버전 편차 약간 허용 + 최신 API(JCEF, Code Vision) |
| C-28 | Step 4 배포: **zip 수동 설치** (Settings › Plugins › Install Plugin from Disk) | 사용자 결정. VS Code `.vsix`와 같은 방식. 사내 플러그인 저장소는 필요 시 추가 |
| C-29 | Step 4 구현 언어: **Java 21** (Gradle Groovy DSL, IntelliJ Platform Gradle Plugin 2.x) | 사용자 결정. 팀 BE와 같은 언어로 직접 수정하기 쉽게 |
| C-30 | **매핑 파일 방식 추가** — 저장소 `.devpbara/`에 "코드 심볼 ↔ SPEC" 매핑(CodeTour 느낌, **순서 없음**). `@spec` 주석 방식도 **유지(병행)** | 사용자 결정 (2026-10-15). 코드 수정 없이 한곳에서 관리. 형식·규칙: [`spec-link-file-format.md`](spec-link-file-format.md) |
| C-31 | 매핑은 **웹 역방향(기획서 → 코드)까지 이번 범위**. 웹(BE+FE) 작업은 **git worktree `../pdlink-web-links`(브랜치 `feature/spec-link-web`)에서 별도 채팅**으로, IDE(VS Code·IntelliJ)는 main에서 | 사용자 결정. 병렬 작업 격리 |
| C-32 | 매핑 대상 언어: **Java, JS, TS, Python**. 언어 선택 = **`.devpbara/{언어}.json` 파일을 두는 것** (예: `java.json`, `ts.json`) | 사용자 결정. 쓰는 언어 파일만 만들면 됨 |
| C-33 | 매핑 표기·범위 (에이전트 추천 수용): ① **상수·필드도 대상** (Java 필드·enum 상수, Python 모듈/클래스 변수) ② 매핑은 **선언 단위까지**, 메서드 안 세부 위치는 `@spec` 주석 ③ Java 메서드는 **오버로드일 때만 파라미터 타입** 표기 (파라미터 변경에 덜 끊어지게) ④ Java 심볼에 **패키지 생략** (`file` 경로로 충분) | 사용자 확인 (2026-10-15). 주석 방식이 병행되므로 매핑은 선언 단위로 충분 |
| C-35 | 문서 뷰어 레이아웃: **좌측 목차(페이지 썸네일) + 가운데 세로 스크롤 + 우측 핀 목록** (가로 캐러셀 폐기) | 사용자 결정(화면 시안 제공, 2026-10-15). 세부는 T1-15 |
| C-36 | UI 디자인 기준은 루트 **`DESIGN.md`** (화이트 베이스, 채우지 않는 버튼, 선택=하늘색, 대표 행동만 Capy Brown). FE는 `tokens.css` 변수로 구현 | 사용자 결정(2026-10-15). 세부는 T1-16, DESIGN.md §7 |
| C-37 | 웹 앱 내비: 상단 바 → **좌측 접이식 사이드바**(접으면 아이콘+툴팁). 문서 카드에 **코드 확인**(지금은 FE에서 핀별 API 집계)과 **공개 범위 표시**(현재 상태 "전체 공개"만, 권한 기능은 T1-18 등록만) | 사용자 결정(시안 제공, 2026-10-15). 세부는 T1-17 |
| C-38 | (C-23 변경) **주석 복사에 기호 선택**: `// @spec: …`(Java·JS·TS) / `# @spec: …`(Python). 핀 선택 시 액션은 **가로로 꽉 찬 버튼을 세로로** 줄세우고, [주석 복사]를 누르면 아래에 기호별 버튼이 펼쳐짐 | 사용자 결정 (2026-10-15). Python은 `#` 주석. 파서는 기호를 안 보므로 인식 규칙 변경 없음 |
| C-43 | 웹 로고를 사용자 제공 카피바라 SVG로 교체 | 사용자 요청 (2026-11-30). T1-17 작업 메모 참고 |

## 미정 (사용자 결정 필요)

| ID | 질문 | 메모 / 후보 |
|---|---|---|
| D-13 | 문서 접근 권한 모델 (T1-18) | **사용자: 지금은 구현 안 함, 태스크만** (2026-10-15). 정할 것: 공개 범위(전체 / 지정 사용자·그룹 / 나만), 역할(보기·편집·관리), 소유자, 권한 없는 사람이 코드 속 SPEC 링크를 열 때 표시 |
| D-12 | Figma import 진행 여부 / 토큰 | **사용자: 일단 미룸** (2026-10-15). 읽기 전용 토큰(Personal Access Token, file read)이면 충분할 것으로 봄 → 진행 시 서버 설정 토큰 1개 방식이 유력 |
