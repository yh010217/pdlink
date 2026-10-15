# 에이전트 판단 기록

사용자가 위임한 범위에서 **에이전트가 스스로 정한 것**을 개발 순서(task 순)로 남긴다.
사용자가 직접 정한 것은 [`DECISIONS.md`](DECISIONS.md)(C-xx)에 있다.

- 바꾸고 싶은 항목이 있으면 ID(예: `J-02-01`)로 말하면 된다. 사용자가 확인/변경하면 DECISIONS.md(C-xx)로 옮긴다.
- 되돌리기 난이도: **쉬움**(설정·코드 몇 줄) · **보통**(여러 파일 수정) · **어려움**(데이터가 쌓인 뒤엔 마이그레이션 필요)
- ID: `J-{task 번호}-{순번}` (T1-02 → `J-02-xx`). Step 2 이후는 `J-2-{task}-{순번}`

---

## T1-01 프로젝트 셋업

| ID | 판단 | 이유 | 되돌리기 |
|---|---|---|---|
| J-01-01 | Spring Boot **4.1.1**, Gradle **Groovy DSL**, Gradle wrapper 9.8.1 | 작성 시점 최신 GA(C-14 "4.x"). Groovy DSL은 Initializr 기본 | 쉬움 |
| J-01-02 | 설정 파일은 `application.yml` (properties 아님) | 계층 설정이 읽기 쉬움 | 쉬움 |
| J-01-03 | 헬스체크는 Actuator 대신 직접 만든 `GET /api/health` | 의존성 최소. 운영 모니터링 필요해지면 Actuator 추가 | 쉬움 |
| J-01-04 | DB 없이 뜨는 **`nodb` 프로필을 기본값**으로 | DB 미생성 상태(C-07)에서도 서버·FE 개발 가능하게 | 쉬움 |
| J-01-05 | `FileStorage`는 key 기반 API(`save/load/exists/delete`), key는 `/` 구분 상대경로, 루트 밖(`../`) 거부 | 로컬→다른 저장소 교체 대비(C-08), 경로 탈출 방지 | 보통 |
| J-01-06 | Lombok 포함 — JPA Entity/주입 보일러플레이트용. **도메인 객체에는 쓰지 않음** | 도메인은 순수 Java로 명시적으로(be-architecture) | 쉬움 |
| J-01-07 | FE 스타일은 **일반 CSS 파일** (Tailwind·CSS-in-JS 미도입) | 의존성 최소, 사용자가 직접 수정하기 쉬움. 화면이 늘면 재검토 | 보통 |
| J-01-08 | FE 서버 상태·전역 상태 라이브러리 미도입 (React Query, Zustand 등). `shared/api`의 fetch 래퍼만 | 아직 필요 없음. 캐싱·재시도 필요해지면 React Query 도입 검토 | 쉬움 |
| J-01-09 | React Router는 data router(`createBrowserRouter`) 방식 | 최신 권장 방식, 추후 loader 사용 가능 | 쉬움 |
| J-01-10 | 개발 중 `/api`는 **Vite 프록시**로 BE 연결, CORS 설정 없음 | 설정 단순. 배포 구조(같은 도메인 서빙 vs 분리)는 D-08 때 결정. 익스텐션용 CORS는 T1-04 | 쉬움 |
| J-01-11 | FSD 검사는 ESLint `no-restricted-imports`로 **slice deep import만** 차단. 레이어 방향 검사 도구(steiger 등)는 미도입 | 가볍게 유지(C-16). 레이어 방향은 리뷰로 | 쉬움 |
| J-01-12 | FSD 레이어 폴더는 **필요할 때만** 생성 (현재 `app`, `pages`, `shared`만) | 빈 폴더 지양(C-16) | 쉬움 |
| J-01-13 | Prettier: 작은따옴표, 세미콜론, 줄 길이 100 / `.editorconfig` LF·UTF-8 | 일반적인 TS 관례 | 쉬움 |
| J-01-14 | 에이전트 도구 캐시는 저장소 안 `.cache/` (gitignore) | 저장소 폴더 밖에 쓰지 않기 위해 | 쉬움 |

## T1-02 데이터 모델 & 저장소

| ID | 판단 | 이유 | 되돌리기 |
|---|---|---|---|
| J-02-01 | **공개 번호 = PK**. `DOC-{n}`/`SPEC-{n}`의 n이 `documents.id`/`specs.id`. 내부 PK 따로 두지 않음 | 번호가 전역 유일·재사용 금지(C-03, C-11)이고 행을 물리 삭제하지 않으므로 분리할 이유가 없음. FK·매핑이 단순해짐 | 어려움 |
| J-02-02 | 번호 발급은 **MariaDB SEQUENCE**(`document_seq`, `spec_seq`, NOCACHE)를 저장 **전에** `Repository.nextId()`로 받음 | 동시 생성에도 중복 없음. 도메인 객체가 생성 시점부터 ID를 가짐. 롤백 시 번호 건너뜀은 허용(재사용은 아님) | 보통 |
| J-02-03 | `pages`는 내부 자동증가 PK + `(document_id, page_number)` 유니크. `specs`는 이 둘로 **복합 FK** | 페이지는 공개 ID가 필요 없음. 없는 페이지에 핀이 붙는 것을 DB가 막음 | 보통 |
| J-02-04 | **문서도 soft delete** (`documents.deleted_at`) | 삭제된 문서의 핀을 코드 주석이 계속 참조할 수 있음(C-11과 같은 이유) | 쉬움 |
| J-02-05 | 이미지 위치는 URL이 아니라 **FileStorage key**(`image_key`)로 저장, URL은 응답 시 `PUBLIC_BASE_URL`로 조립. key 규칙 `documents/DOC-{n}/page-{p}.{ext}` | 도메인·서버 주소 변경(D-08)에 DB가 영향받지 않음 | 보통 |
| J-02-06 | `total_pages` 컬럼 없음 — 페이지 수로 계산 | 중복 데이터 불일치 방지 | 쉬움 |
| J-02-07 | 좌표는 `DOUBLE` + DB CHECK(0~1, x1<x2, y1<y2). 서버 최소 크기 **0.001**(비율), 픽셀 기준 최소 크기는 FE에서 | 세로로 긴 화면정의서에서도 작은 영역 허용, 클릭 실수(크기 0)만 서버에서 차단 | 쉬움 |
| J-02-08 | 길이 제한: 문서 제목 200, 핀 이름 100, 설명 2000자. TEXT 대신 `VARCHAR` | 화면 표시에 충분. Hibernate `validate` 타입 불일치 위험 회피 | 쉬움(늘리는 마이그레이션) |
| J-02-09 | 시간은 `LocalDateTime` ↔ `DATETIME(6)`, 기준 시간대 **Asia/Seoul 고정**(`APP_TIME_ZONE`), 현재 시각은 `Clock` 빈으로만 | Windows 개발/Linux(UTC일 수 있음) 배포 간 시각 일관성. 테스트에서 시각 고정 가능 | 보통 |
| J-02-10 | `documents`, `specs`에 `version` 컬럼(**낙관적 락**, `@Version`) | 동시 수정 충돌 감지 + Spring Data가 신규/기존을 구분하는 기준으로 사용 | 쉬움 |
| J-02-11 | JPA 연관관계는 **Document↔Page만**(같은 Aggregate). Spec은 `document_id`, `page_number` 값으로만 참조 | be-architecture: Aggregate 경계 밖은 ID 참조. 지연로딩 문제 감소 | 보통 |
| J-02-12 | 마이그레이션 롤백 스크립트 없음. 개발 중 초기화는 DB 재생성, 적용된 V 파일은 수정 금지 | Flyway Community는 undo 미지원 | 쉬움 |
| J-02-13 | 시드는 SQL이 아니라 **Java 시더**(`local` 프로필, 문서 0개일 때만). 샘플 PNG를 생성해 저장소에 실제로 넣음 | SQL 시드는 이미지 파일이 없어 뷰어 개발에 못 씀. 도메인 코드 경로도 함께 검증 | 쉬움 |
| J-02-14 | 기본 프로필은 계속 `nodb`, DB 사용 시 `local` 프로필로 실행 | DB가 아직 없음. DB 생성·확인 후 기본값을 `local`로 바꿀지 재판단 | 쉬움 |
| J-02-15 | 문자셋 `utf8mb4` / `utf8mb4_unicode_ci`, MariaDB **10.6+** 권장 | 한글·이모지. SEQUENCE(10.3+), CHECK(10.2+) 필요 | 어려움 |
| J-02-16 | `users`는 테이블만(`login_id`, `password_hash`, `display_name`, `role`=ADMIN/MEMBER). 도메인·로그인 코드는 T1-14. `created_by`는 nullable | 계정 생성 방식(D-09) 미정이어도 호환되는 최소 구조. 인증 도입 전 데이터 허용 | 보통 |
| J-02-17 | 공통 예외 `BusinessException` + `ErrorCode`(code, HTTP 상태 int). 도메인은 Spring 타입 없이 에러 표현. 전역 핸들러는 T1-04 | 공통 에러 포맷 `{ error: { code, message } }` 대비, 도메인 순수성 유지 | 쉬움 |
| J-02-18 | 삭제는 멱등(이미 삭제면 무시), 삭제된 문서/핀 수정 시 `DOCUMENT_DELETED`/`SPEC_DELETED`(409) | 중복 요청에 안전. 삭제 후 수정은 명백한 오류 | 쉬움 |
| J-02-19 | 핀 이름·문서 제목은 앞뒤 공백 제거, 설명은 서식 유지(빈 값이면 null) | 설명은 줄바꿈 등 형식이 의미 있음 | 쉬움 |
