# T1-01 프로젝트 셋업

- 우선순위: P0
- 의존: C-07, C-08, C-13~C-19 확정 (블로커 없음)
- 상태: ✅ (FE↔BE 동시 실행 연동 확인은 사용자 직접 확인 예정)

## 할 일
- [x] 저장소 구조: 모노레포, Step 1은 `web/` (C-05)
- [x] `web/` 내부 FE/BE 분리 방식 결정 → `web/server`, `web/client` (C-13)
- [x] BE 프로젝트 초기화 (Spring Boot 4.1.1, Java 21, Gradle 9.8 — C-14), 구조는 `.claude/rules/be-architecture.md` (C-17), `GET /api/health`
- [x] FE 프로젝트 초기화 (Vite 8 + React 19 + TS 6 + React Router 8 — C-15), FSD 골격 (C-16), 라우팅 (`/`, `/docs/:docId`, `/view/:specId`, `/login`, 404)
- [x] MariaDB 접속 설정 + Flyway 세팅 — DB 미생성이라 연결 테스트 안 함. 기본 프로필 `nodb`로 DB 없이 기동
- [x] 파일 저장소 추상화: `FileStorage` + `LocalFileStorage`, 루트 `devpbara.storage.root` (C-08)
- [x] 환경변수: `PUBLIC_BASE_URL`, `STORAGE_ROOT`, `DB_URL/USERNAME/PASSWORD`, `SERVER_PORT` — JWT 시크릿/만료는 T1-14에서 추가
- [x] 로컬 실행 방법 README (`web/README.md`, `web/server/README.md`, `web/client/README.md`)
- [x] lint, formatter: FE ESLint(+FSD import 규칙) + Prettier, 공통 `.editorconfig`
- [x] git init + .gitignore (origin: https://github.com/yh010217/pdlink.git)

## 완료 기준
- 로컬에서 FE/BE 동시 실행, FE에서 BE 헬스체크 호출 성공
  - BE 단독 기동 + `/api/health` 응답 확인함. FE는 빌드·lint 통과, 헤더에 서버 상태 표시 (실제 연동은 사용자 확인)

## 작업 메모

### FE FSD 적용 규칙 (C-16, 가독성 우선)
- 레이어: `app` / `pages` / `widgets` / `features` / `entities` / `shared` (`processes`는 사용 안 함)
- import는 아래 레이어 방향으로만 (`pages → widgets → features → entities → shared`). 같은 레이어 slice끼리 직접 import 금지
- slice 외부 노출은 `index.ts`(public API)로만 — ESLint `no-restricted-imports`로 deep import 차단. 레이어 방향은 린트로 검사하지 않음(리뷰로)
- segment(`ui`/`model`/`api`/`lib`)는 **필요할 때만** 생성. 빈 폴더·파일 1개짜리 깊은 중첩 만들지 않음
- 애매하면 아래 레이어(entities/shared)에 두지 말고 사용하는 쪽에 먼저 두고, 재사용 생기면 내림
- 레이아웃(`RootLayout`)은 `app/layout`에 둠

### BE
- 기본 프로필 `nodb`: Flyway off, `hibernate.boot.allow_jdbc_metadata_access=false` + MariaDBDialect 명시, `ddl-auto=none`. DataSource는 lazy라 기동 시 접속 안 함. **T1-02에서 DB 만들면 기본 프로필 전환**
- 운영 기본: `ddl-auto=validate`, 스키마는 Flyway(`classpath:db/migration`, `flyway-mysql` 모듈)
- Spring 빈에 생성자가 2개 이상이면 기본 생성자를 찾다 실패함 → 생성자 1개 유지
- `FileStorage` 인터페이스도 `infrastructure/storage`에 둠 (be-architecture §7). key는 '/' 구분 상대경로, 루트 밖(`../`) 거부

### Spring Boot 4.x 참고
- auto-configuration 모듈 분리 → Flyway는 `spring-boot-starter-flyway` 사용 (Initializr 기본)
- 테스트 슬라이스 패키지 이동: `org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest`
- Jackson 3 기본 (패키지 `tools.jackson`) — JWT 라이브러리/직렬화 설정 시 주의

### FE 참고
- React Router 8: `createBrowserRouter`는 `react-router`, `RouterProvider`는 `react-router/dom`에서 import
- TS 6: `baseUrl` 없이 `paths`만 사용 (`@/*` → `src/*`), Vite alias와 맞춤
- 개발 서버는 IPv4 루프백(`127.0.0.1:5173`)에 바인딩하고 `/api`를 `http://127.0.0.1:8085`로 프록시한다. Windows에서 Vite가 IPv6 루프백에만 바인딩되어 IntelliJ JVM이 연결하지 못하는 문제를 피한다.

### 도구 캐시 (저장소 밖에 쓰지 않기 위해)
- 에이전트는 `GRADLE_USER_HOME=<repo>/.cache/gradle`, `npm_config_cache=<repo>/.cache/npm`로 실행함. `.cache/`는 gitignore
- 사용자가 IntelliJ/터미널에서 평소대로 실행하면 기본 위치(`~/.gradle`, npm 캐시)를 쓰며 문제 없음
