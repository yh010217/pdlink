# 작업 로그

최신 항목이 위로. 형식: `## YYYY-MM-DD` → 한 일 / 다음 할 일 / 블로커.

---

## 2026-12-09

**한 일**
- **T1-28/29 화면 피드백**: Space 댓글을 본문 폭이 바뀌지 않는 우측 팝오버로 바꾸고, 관련 기획서·구현 대상·참고 규칙을 상단 ID 칩으로 정리했다. DOC 칩에 Ctrl 미리보기를 추가했다. 웹 빌드 통과.
- 로컬 데모 DB에 `![[spec:SPEC-2]]`·`![[spec:SPEC-3]]` 카드와 블록 댓글이 있는 예시 Space(`SPACE-5f0659e1-2835-47a8-b216-c953946c20be`)를 생성했다.
- **T1-31**: 웹의 새 문서 업로드를 백그라운드 처리로 분리하고, 목록·상세 상태 확인과 실패 표시를 추가했다. `feature/async-document-upload` 워크트리에서 웹 빌드와 서버 `-PwithClient assemble compileTestJava` 통과.

**다음 할 일**
- (사용자, T1-28/29) 예시 Space에서 댓글을 펼칠 때 본문 폭이 고정되는지, DOC·SPEC Ctrl 미리보기와 좁은 화면 배치를 확인한다.
- (사용자, T1-31) 실제 PDF 업로드의 목록·상세 상태 전환, 실패 표시, 처리 중 서버 재시작 후 재처리를 확인한다.

**블로커** - 없음.

## 2026-12-06

**한 일**
- **T1-27**: Spaces 목록·상세에 별표를 추가하고 새 사이드바에 개인 등록 목록과 바로가기를 배치했다. 로그인 계정별 등록·해제 API와 Flyway V6를 추가했다. 웹 빌드와 서버 `-PwithClient assemble compileTestJava` 통과.
- **T1-27 화면 피드백**: Space 목록의 별표를 행 왼쪽으로 옮기고, 별표 주변까지 행 전체에 호버 배경을 적용했다. 웹 빌드 통과.
- **T1-27 화면 피드백**: 즐겨찾기 선택 표시를 배경·테두리 없는 갈색 별표로 바꿨다. 웹 빌드 통과.
- **T1-17 화면 피드백**: 공용 검색창의 테두리와 포커스 링을 바깥 영역에만 표시하도록 수정했다. 웹 빌드 통과.
- **T1-28**: Space를 ID가 있는 블록 본문으로 전환하고, `![[spec:…]]` 카드와 Space·블록 스레드를 추가했다. Markdown 변환과 MCP 블록 수정 계약을 반영했다. 웹 빌드와 서버 `-PwithClient assemble compileTestJava` 통과.
- **T1-29**: Space에 여러 기획서의 SPEC을 한번에 삽입하는 선택 창과 원본을 여는 관련 기획서 목록을 추가했다. 웹 빌드와 서버 `-PwithClient assemble compileTestJava` 통과.
- **로컬 백엔드**: 기존 데모 DB를 사용해 새 빌드로 재시작했다. 기동 과정에서 T1-28의 Flyway V7~V10 적용을 확인했다.
- **데모 페이지 이미지 복구**: 데모 DB의 원본 페이지 이미지 4개를 데모 작업 트리에서 `web/server/data/space-demo-storage`로 복사했다. 데모 DB로 실행할 때 이 경로를 `--devpbara.storage.root`로 지정한다.

**다음 할 일**
- (사용자, T1-27) 별표 등록·해제, 새로고침 후 유지, 두 계정의 목록 분리, 접힌 사이드바에서 별표 목록이 열리는지 확인한다.
- (사용자, T1-28) 마이그레이션된 Space의 읽기와 웹에서 두 종류의 줄바꿈·카드 이동/교체·댓글, IDE 읽기·MCP 블록 수정 경로를 확인한다.
- (사용자, T1-29) 서로 다른 기획서에서 고른 SPEC의 링크·카드 삽입과 웹·IDE의 원본 문서 이동을 확인한다.

**블로커** - 없음.

## 2026-12-05

**한 일**
- [보류 및 후속 검토](DEFERRED.md)를 추가했다. GitLab 후속 구현은 미루고(C-44), MCP·Skill의 첫 검증을 검색 가능한 PDF와 MariaDB 문서 내 검색으로 잡았다(C-45). 서버 OCR, 별도 검색 엔진, 임베딩·벡터 저장소, 자동 주제 트리의 재검토 조건을 기록했다.
- **T1-21/22**: Spring의 인증된 `/api/mcp`, PDF 페이지 검색(V4), 이미지 조회·SPEC 생성 도구, 공용 Skill을 추가했다. JBR 21로 `assemble compileTestJava` 통과.
- **T1-21/22 문서**: 로컬 실행·클라이언트 연결 예시, 도구별 입출력과 실제 PDF로 확인할 시나리오를 보강했다.
- **T1-22**: 기존 Skill에 미지원 기획서의 변환 기준(C-46)을 추가했다. HTML은 검색 가능한 PDF 또는 화면 캡처 후 페이지 지정으로 안내하고, 클라이언트가 도구에 맞춰 변환 방법을 선택한다.
- **T1-23 / T2-10 / T3-09 / T4-10**: Space·SPEC 역할, `.devpbara/changes/`의 로컬 Git 연결·diff, GitLab의 열린 MR·대상 브랜치 조회를 구현했다. 서버·웹·VS Code 빌드와 IntelliJ IDEA 2025.3.3 플러그인 패키징을 확인했다.
- **T1-24**: VS Code·IntelliJ의 SPEC 웹뷰에 읽기 전용 Space와 SPEC 왕복 탐색을 추가했다. 웹·VS Code 빌드, IntelliJ IDEA 2025.3.3 플러그인 패키징을 확인했다.
- **T1-25/26**: Space의 명시적 SPEC 참조, Ctrl 미리보기, Space·변경 MCP와 작업별 Skill을 추가하고 사용자 시나리오를 갱신했다. 웹 빌드와 서버 `assemble compileTestJava`를 확인했다.
- **T1-10**: SPEC 영역을 투명한 점선으로 바꾸고, 일반 선택은 모서리만, 링크 이동은 주변까지 짧게 강조하도록 적용했다(C-50). 웹 `npm run build` 통과.
- **T1-10**: 화면 피드백을 반영해 점선을 굵게 하고, 모서리 강조를 사각형 전체가 두 번 천천히 밝아지는 효과로 바꿨다(C-51). 웹 `npm run build` 통과.

**다음 할 일**
- (사용자, T1-22) 첫 검증에 사용할 MCP 클라이언트에서 검색 가능한 PDF 업로드, 스캔본 OCR·HTML 변환 안내, 페이지 검색·이미지 확인·SPEC 생성을 확인한다.
- (사용자) [Space·변경 시나리오](space-change-user-scenarios.md)에 따라 로컬 커밋 연결과 열린 GitLab MR의 변경 표시를 실제 환경에서 확인한다.
- (사용자, T1-24) IDE에서 관련 Space를 읽고 SPEC 핀과 왕복하며, Space 대상의 로컬 변경과 브라우저 MR 링크를 확인한다.
- (사용자, T1-25/26) 웹·IDE에서 참조 미리보기와 링크 이동을, MCP 클라이언트에서 조회·저장·revision 충돌 흐름을 확인한다.
- (사용자, T1-10) 화면에서 SPEC 그리기, 클릭·목록 선택, 링크 이동 시 점선과 강조 효과를 확인한다.

**블로커** - 없음.

## 2026-11-30

**한 일**
- **T4-03/04**: IntelliJ API 클라이언트에 HTTP/1.1을 지정했다. 로그인 전 Code Vision 항목이 남아도 로그인 후 클릭하면 기획서 패널이 열리도록 보완했다. IntelliJ IDEA 2025.3.3 기준 `buildPlugin` 통과.
- **T1-01**: Vite 수신 주소와 `/api` 프록시 대상을 IPv4 루프백으로 지정했다. `npm run build` 통과.
- **T1-17**: 사용자 제공 카피바라 SVG(C-43)를 사이드바·로그인/회원가입·브라우저 탭에 적용했다. `npm run build` 통과.
- VS Code 주석 인덱스 구현 상태를 다이어그램에 반영했다. `feature/spec-link-web`에는 `main`에 없는 커밋이나 미커밋 변경이 없으며 T3-06/07은 대기 상태다. 웹·IDE 시연 가이드는 별도 `docs/user-demo-guide` 브랜치로 정리했다.

**다음 할 일**
- (사용자, T4-06) `http://localhost:5173` 로그인과 `Highlight: None`에서 남은 항목 클릭, JCEF 호스트 페이지 가로채기와 `setToken` 전달 후 별도 로그인 없이 기획서 패널이 열리는지 확인.

**블로커** - 없음.

## 2026-11-29

**한 일**
- **T2-09 ✅**: VS Code 소스 저장과 IDE 이름변경·삭제 시 Git 저장소별 주석 인덱스 갱신, 재구성 명령과 JSON 충돌 안내 구현. `npm run build` 통과.
- [내부 검토용 사용 흐름 초안](user-guide-draft/README.md) 작성: 웹 문서·핀 공유 → IDE 기획서 확인 → GitLab 코드 역추적. IDE 매핑 대안과 관리자 준비 과정, 화면별 이미지 자리와 사용 순서를 별도 설명. 화면 문구·지원 범위를 코드와 대조하고 문서 링크·앵커 확인.

**다음 할 일**
- VS Code 실제 동작 확인. IntelliJ T4-09는 독립 구현 가능하며, 서버 T3-08은 T3-06 통합 뒤 진행.
- 사용 초안 검토 후 필요한 화면을 캡처할 때 [이미지 플레이스홀더 흐름](user-guide-draft/04-image-plan.md) 참조.

**블로커** - T2-09 없음.

## 2026-10-20

**한 일**
- **다이어그램 마무리**: `diagrams/README.md`부터 DB ERD·웹·IDE·현재 GitLab·후속 정합성 복구를 6개 Markdown, 14개 Mermaid로 정리. 문구와 현재 코드의 책임·호출 순서를 보정하고 루트/tasks README에 진입 링크 추가.
- 검증: 저장소 내부 `.cache/diagram-review` 도구로 Mermaid SVG 렌더링 및 문서 상대 링크 확인. 애플리케이션 코드 변경 없음.
- **주석 인덱스 후속 계약**: `.devpbara/comment-index.json`의 `{version: 1, files: string[]}`와 저장 시 동기화·오류 처리·서버 정합성 규칙을 `spec-comment-index-format.md`에 정리(J-L-12).
- **후속 task 등록**: T2-09(VS Code), T4-09(IntelliJ), T3-08(서버 복구). 서버는 T3-06 BE 통합 후 진행하며 IDE 작업은 독립 진행(J-L-13). worktree에 추가 커밋·미커밋 변경이 없어 기존 T3-06/07 대기 상태 유지.
- 사용자 질문 코드 확인: 같은 메서드에 여러 SPEC 연결과 선언 위 `외 N`·클릭 목록은 기존 지원. **메서드명 호버의 다중 SPEC 집계는 미구현**, 현재 호버는 주석 위치만 처리. 형식 문서·IDE 다이어그램에 명시.
- **T1-18 보류 재확정(C-41)**: 사용자·그룹 × 자원 계층 × 행동 × 허용/거부 방향을 `access-control-design.md`에 정리. 다른 기능 구현·기본 동작 확인 후 최종 마무리 단계에 구현한다. 충돌 우선순위·관리자 예외 등 세부는 D-13으로 남김.
- **T1-20 SSO 계획(C-42)**: 현재 인증 코드를 확인해 `sso-integration-plan.md`와 `diagrams/06-sso-design.md` 작성. 외부 검증 → 내부 사용자 연결 → 기존 TokenIssuer, 비밀번호 없는 계정·콜백 완료·IDE 전달·권한 분리를 정리. 신규 Mermaid 렌더링·문서 상대 링크 검증 통과. 계획만 완료하고 실제 연동은 D-14/15 회사 규격·정책 확인까지 보류. 설계 판단 J-20-01~03.

**다음 할 일**
- main 개발 후보: T2-09 또는 T4-09 주석 인덱스 자동 동기화.
- 웹 별도 작업: T3-06 → T3-07. T3-06 BE 통합 후 T3-08 복구 구현, 이후 T1-19 문서 단위 조회 API 조율.
- 메서드명 호버에서 다중 매핑을 표시하려면 별도 IDE 기능 구현 필요.
- 기존 사용자 화면·IDE 실제 동작 확인은 유지.
- 접근 권한 T1-18은 일반 다음 작업에서 제외하고 최종 마무리 단계에 재개.
- 회사에서 클라우독의 외부 앱 SSO 제공 여부·실제 IdP·규격·등록/테스트 환경(D-14), 계정 연결·운영 정책(D-15)을 확인하면 T1-20 재개.

**블로커** - 문서 작업 없음. T3-08 구현은 T3-06 BE 통합 대기. SSO 실연동은 D-14/15 확인 대기.

## 2026-10-19

**한 일**
- 주석 인덱싱 설계 논의: **C-39** 파일 인덱스 + 서버의 커밋별 위치 계산·캐시 방향 채택. 서버 분석 결과는 DB에만 저장하고 GitLab JSON 수정·추가 커밋 없이 처리하는 세부안 **J-L-11** 기록. 기능 구현은 아직 진행하지 않음.
- **C-40** 정합성 복구 방향 합의: 인덱스 미등록 변경 파일 검사, 초기 발견, DB 추적, 재시작 catch-up, 결과·성공 SHA의 일관된 확정. 아직 미구현.
- **다이어그램 초안 작성**: `diagrams/README.md`부터 DB ERD, 웹·IDE·현재 GitLab 시퀀스, 후속 인덱스·복구 설계까지 6개 Markdown 파일 작성. 현재 main 코드와 V1~V3 스키마 확인. 사용자 PC 종료로 최종 문구·Mermaid·링크 검토와 README 연결은 미완료.

**다음 할 일**
- 우선 `diagrams/` 초안의 문구(한국어 통일 포함)·Mermaid 문법·상대 링크를 검토하고, 루트 및 tasks README에 진입 링크 추가. 현재 구현과 후속 설계 표시 유지.
- 주석 인덱스 형식과 IDE 자동 동기화·서버 연동을 후속 task로 구체화하고, 기존 T3-06/07 심볼 매핑 작업과 조율.
- 기존 사용자 화면·IDE 확인 및 웹 역방향 worktree 통합 대기 유지.

**블로커** - 없음

## 2026-10-16

**한 일**
- **T2-08 ✅** VS Code 매핑 CodeLens, 탐색기 SPEC별 연결 트리, Problems 경고, 편집기 우클릭으로 연결 추가, CodeLens/트리에서 삭제. 기존 주석 방식 병행. T2-07 완료 상태도 표에 반영.
- **T4-07/08 ✅** IntelliJ Java/JS/TS/Python 매핑 해석·gson 편집, 문서/VFS 변경 감지, Code Vision, Tool Window "연결" 탭, 추가/삭제·매핑 파일 경고.
- 매핑 검증: VS Code `npm run build`, IntelliJ 2025.3.3 기준 `buildPlugin` 및 `compileTestJava` 성공. 테스트 실행·서버 호출·IDE 기동은 생략.
- **T1-17 보완**: 글자 크기 공통 토큰 확대(본문 15px·카드 제목 18px), 카드 공개 범위를 지구본 아이콘으로 축소, 수정일·이름 변경·삭제를 `⋯` 메뉴로 이동, 코드 확인을 하단 전폭 행으로 정리. `DropdownMenu` 공용 컴포넌트 추가(키보드 이동·Esc·바깥 클릭). 문서 설명 추가는 사용자 요청 취소로 제외
  - 추가 피드백: 코드 확인 버튼을 카드 하단 안쪽으로 배치(좌우·아래 16px 여백), 연한 Capy Brown 배경과 호버 토큰 추가
  - 코드 확인 버튼의 `<>` 아이콘 제거, 문구만 중앙 유지(16px·600)
- **T1-15 헤더 보완**: `← 문서` 제거, 목차 토글을 헤더 왼쪽으로 이동, 제목 중앙 정렬, 제목 오른쪽 페이지 추가·맨 오른쪽 핀 추가를 테두리 없는 파란 텍스트 액션으로 변경. 좁은 뷰어에서는 제목 별도 행
  - 패널 조작을 헤더 토글로 통일: 목차 안 collapse 제거, files 버튼은 열림 시 활성 표시. 핀 목록 토글은 핀 추가 오른쪽으로 이동, 패널 안 접기·떠 있는 펼치기 버튼 제거
- 검증: `web/client`의 `npm run build`, `npm run lint` 통과. DESIGN.md의 글자 스케일·메뉴 사용 규칙 동기화

**다음 할 일**
- (사용자) 문서 목록의 글자 크기와 `⋯` 메뉴·코드 확인 화면 확인
- (사용자) VS Code F5 재시작 / IntelliJ ZIP 설치 → 코드 우클릭 "이 위치를 SPEC에 연결" → 생성된 `.devpbara/{언어}.json`, 선언 위 표시, 연결 목록, 이름 변경 후 끊어진 연결 경고 확인.
- 웹 역방향은 별도 worktree의 T3-06/07 진행 후 통합. T2-06 호버 이미지·T4-06 최소 버전 확인은 기존 보류 유지.

**블로커** - 없음

## 2026-10-15

**한 일**
- **T1-15 ✅** 뷰어 레이아웃 개편 (사용자 시안, C-35): 좌측 목차(썸네일, 접기) · 가운데 세로 스크롤 · 우측 핀 목록(밑줄 탭·카드, 접기). 스크롤 위치로 현재 페이지 추적(URL replace), Embed도 세로 스크롤. 판단 J-15-01~07
  - 다음: (사용자) 화면 동작 확인 — 스크롤/목차 이동, 딥링크 하이라이트, 핀 그리기·이동, 패널 접기
- **T1-16 ✅** DESIGN.md 기준 컬러 정리 (C-36): `app/tokens.css` 3단 토큰(팔레트→의미→컴포넌트), index.css HEX 제거, 버튼 Outline/Ghost/Brown/Selected/Danger 체계(파란 채움 제거), 흰 바탕, 핀 Capy Brown. DESIGN.md §7 구현 문서 추가. 판단 J-16-01~09
  - 다음: (사용자) 전체 화면 색·대비 확인 (로그인, 목록, 뷰어, 관리자, embed 다크)
- **T1-17 ✅** 앱 좌측 접이식 사이드바(상단 바 대체, 툴팁, 뷰어 기본 접힘) · 문서 목록 카드 개편 · 카드 "코드 확인" 창(핀별 API 집계) · "전체 공개" 표시 (C-37, J-17-01~07)
  - 등록만: T1-18 문서 접근 권한(D-13), T1-19 문서 단위 연결 코드 API
  - 결정 번호 재정리: 다른 세션의 매핑 C-33과 겹쳐 뷰어 레이아웃 C-33→**C-35**, DESIGN.md 기준 C-34→**C-36**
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

- 결정 확정: D-05 → C-20(PDF 서버 변환) · D-09 → C-21(자체 가입 + 승인 구조, 현재 차별 없음) / C-22(전부 로그인 필요)
- BE 포트 8080 → **8085** (사용자 요청)
- **T1-14 ✅** BE: 가입/로그인/me, 첫 가입자 ADMIN, 승인 API, Spring Security JWT(HS256), 공통 에러 응답, V2 마이그레이션 · FE: 로그인/가입 화면, 토큰 보관, 로그인 가드
- **T1-03 ✅** 업로드 API: 이미지/PDF(PDFBox 150dpi) 혼합 업로드, 페이지 추가, 목록(핀 개수), 서명된 이미지 URL
- **T1-04 ✅** 핀 CRUD API, 계약 응답에 `deleted` 필드 추가 → `00-overview.md`, Step 2/3 문서 반영
- **T1-05~T1-10 ✅** FE MVP: 문서 목록/업로드(Ctrl+V, 순서 조정, 진행률), 캐러셀 뷰어, 핀 추가 모드(P)·드래그 생성, 핀 목록/수정/삭제, ID·링크·주석 복사, `/view/SPEC-n` 딥링크 하이라이트
- JUDGMENTS에 T1-14/T1-03/T1-04/FE 판단 추가 (J-14, J-03, J-04, J-05~J-10)

- 결정 확정: D-06 → C-23(주석 포맷 잠정안 그대로) · D-08 → C-24(당분간 Windows PC 로컬, 배포 구성은 에이전트 판단). 사용자: DB 생성·배포·테스트는 마지막에, 테스트 신경 쓰지 말고 진행
- **T1-07 P1 ✅** 선택한 핀 이동/리사이즈 → PATCH position
- **T1-11 ✅** embed 모드 (`/embed/view/SPEC-n`, 읽기 전용, postMessage, 다크 테마, CSP frame-ancestors, `dev/embed-test.html`)
- **T1-12 🟡** PPTX 업로드(Apache POI). Figma는 D-12로 보류
- **T1-13 🟡** 단일 jar 배포 구성(`-PwithClient`, SPA fallback, `prod` 프로필) + `web/scripts/build.ps1`·`run.ps1`·`run.sh`, `web/.env.example`. build.ps1로 jar 생성까지 확인
- JUDGMENTS에 J-07-03~04, J-11, J-12, J-13 추가
- 프로젝트 병렬 진행 논의 → Step 2 "알아서 MVP로" 위임
- 공통 문서 `tasks/spec-comment-format.md` (주석 인식 정규식 + 테스트 예시표, Step 1~4 공용)
- **Step 2 MVP ✅ (T2-01~T2-05)**: `vscode-extension/` — 로그인(SecretStorage), 주석 인식(테스트 13개 통과), CodeLens·호버(페이지 이미지), embed 패널(토큰·테마 중계), `.vsix` 패키징 확인. JUDGMENTS J-2-01~12

- 사용자: Figma 미룸(읽기 토큰이면 될 듯 → D-12 메모), Step 3은 서버가 GitLab 파일 읽기 (C-25)
- **Step 3 MVP ✅ (T3-01~T3-05)**: 코드는 `web/`에 (J-3-01). GitLab API 클라이언트, V3(`gitlab_projects`, `spec_links`), Java 주석 파서(공통 예시표 13개 통과), Push Webhook → 전체(코드 검색)/증분(compare) 스캔, `GET /api/specs/{id}/links`, 핀 패널 "연결된 코드", 관리자 `/admin/gitlab`, `gitlab-sync/README.md` 설정 가이드. JUDGMENTS J-3-01~13

- 결정 확정: C-26(전 JetBrains IDE) · C-27(2025.2+) · C-28(zip 수동 설치) · C-29(Java 21)
- **Step 4 MVP ✅ (T4-01~T4-05)**: `intellij-plugin/` — 주석 인식(테스트 14개 통과), 설정·PasswordSafe 로그인·조회 캐시, Code Vision(`SPEC-n · 이름`), 호버/Ctrl+Q 문서(페이지 이미지), Tool Window JCEF embed 패널(호스트 페이지 가로채기로 web 수정 없음), zip 패키징. JUDGMENTS J-4-xx
- **2025.2 기준 빌드 확인은 보류** (사용자 요청, IDE 약 1GB 다운로드) — 설치된 2025.3.3 기준으로만 빌드 확인. T4-06 + `intellij-plugin/README.md` "배포 전 확인"에 절차 문서화
- Step 2 실사용 테스트(사용자): CodeLens·호버 텍스트·패널 동작 확인. 호버 페이지 이미지는 http 차단 → `data:` URI(큰 이미지 10만 자 제한에 잘림) → 로컬 파일(빈칸) 모두 실패 → **T2-06 신설, 보류** (임시: `devpbara.hover.showImage: false`)

- 결정 확정: C-30(매핑 파일 방식 추가, 주석 병행, 순서 없음) · C-31(웹 역방향 포함, 웹은 worktree `../pdlink-web-links` 별도 채팅) · C-32(Java/JS/TS/Python, `.devpbara/{언어}.json`으로 선택)
- 공통 형식 문서 `tasks/spec-link-file-format.md` (형식·심볼 표기·텍스트 기반 위치 찾기·예시표), 판단 J-L-01~10, task T2-07/08 · T3-06/07 · T4-07/08 추가

**다음 할 일**
- 매핑 파일: (main) T2-07 → T2-08 → T4-07 → T4-08 / (worktree `feature/spec-link-web`) T3-06 → T3-07
- (보류) T2-06 호버 페이지 이미지 — 권장안: 서버 썸네일(`?w=480`) + `data:` URI
- (배포 전) T4-06: `intellij-plugin`에서 2025.2 기준 `buildPlugin` → zip 설치 → 체크리스트 (`intellij-plugin/README.md` "배포 전 확인")
- (사용자, 마지막에) MariaDB DB 생성 → `web/.env` 작성 → `scripts/build.ps1` → `scripts/run.ps1` → 전체 흐름 확인 (`web/README.md` "배포 실행")
- (사용자, 마지막에) `vscode-extension`에서 `npm run package` → `.vsix` 설치 → 서버 주소 설정 → 로그인 → 주석 CodeLens·호버·패널 확인 (`vscode-extension/README.md`)
- (사용자, 마지막에) GitLab 토큰·Webhook 설정 → Push → 핀 패널에 연결된 코드 확인 (`gitlab-sync/README.md`)
- (사용자) JUDGMENTS 검토 — 특히 J-3-01(Step 3 코드를 web에 둔 것), J-03-01(서명 URL), J-05-01(토큰 localStorage), J-14-03("조용히 회원가입" 해석), J-13-01(단일 jar)
- (사용자) Step 4 판단 검토 — 특히 J-4-05-01(JCEF 호스트 페이지 가로채기), J-4-04-01(Code Vision)
- 다음 후보: Figma(D-12), Step 3 "연결된 코드"를 IDE에서 표시(Step 2/4 공통)

**블로커**
- Figma: D-12(미룸) · 실제 동작 확인: DB 미생성(사용자 일정) · Step 4 2025.2 빌드: 사용자 보류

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
