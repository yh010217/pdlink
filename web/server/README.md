# devpbara-server (web BE)

Spring Boot 4.1 / Java 21 / Gradle / MariaDB / Flyway. 패키지 구조·규칙은 [`.claude/rules/be-architecture.md`](../../.claude/rules/be-architecture.md).

## 실행

```powershell
./gradlew.bat bootRun                                         # nodb 프로필 (DB 없이 기동)
./gradlew.bat bootRun --args='--spring.profiles.active=local' # 로컬 MariaDB 사용 + 샘플 데이터
./gradlew.bat build                                           # 빌드 + 테스트
./gradlew.bat bootJar -PwithClient                            # 배포 jar (web/client/dist 포함) — 보통 web/scripts/build.ps1 사용
```

| 프로필 | 용도 |
|---|---|
| `nodb` (기본) | DB 없이 기동. Flyway·JPA 메타데이터 접근 비활성. DB 쓰는 API는 호출 시 실패 |
| `local` | 로컬 MariaDB. 기동 시 Flyway 마이그레이션 적용, 문서가 없으면 샘플 문서 1개(3페이지)·핀 3개 생성 |
| `prod` | 배포. DB·시크릿·`PUBLIC_BASE_URL`·`STORAGE_ROOT` 환경변수 **필수**(기본값 없음), 시드 끔, 로그 파일. `web/scripts/run.ps1`로 실행 (`web/README.md`) |

`-PwithClient`로 만든 jar는 FE 화면도 같이 서빙한다 (`SpaWebConfig`: 없는 경로는 index.html → React Router).

## DB 준비 (MariaDB 10.6+ 권장)

```sql
CREATE DATABASE devpbara CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'devpbara'@'localhost' IDENTIFIED BY '비밀번호';
GRANT ALL PRIVILEGES ON devpbara.* TO 'devpbara'@'localhost';
```

테이블은 직접 만들지 않는다 — `local` 프로필로 기동하면 Flyway가 `src/main/resources/db/migration`을 적용한다.

- 이미 적용된 `V*.sql`은 수정하지 않는다. 스키마 변경은 새 `V{n}__설명.sql`로 추가
- Flyway Community는 롤백(undo)이 없다. 개발 중 초기화는 DB를 지우고 다시 만든 뒤 재기동

## 환경변수

| 이름 | 기본값 | 설명 |
|---|---|---|
| `SERVER_PORT` | `8085` | |
| `PUBLIC_BASE_URL` | `http://localhost:5173` | viewerUrl 등 외부 노출 절대 URL 베이스 |
| `APP_TIME_ZONE` | `Asia/Seoul` | 시각 기록 기준 시간대 (서버 OS 시간대와 무관) |
| `STORAGE_ROOT` | `./data/storage` | 업로드 파일 루트 (Linux 배포 시 절대경로 지정) |
| `DB_URL` | `jdbc:mariadb://localhost:3306/devpbara` | |
| `DB_USERNAME` / `DB_PASSWORD` | `devpbara` / (빈 값) | |
| `JWT_SECRET` | 개발용 값 | access token 서명 키 (32자 이상). **운영 필수 교체** |
| `ACCESS_TOKEN_TTL` | `12h` | access token 유효 기간 |
| `AUTH_APPROVAL_REQUIRED` | `false` | true면 관리자 승인 전 회원 로그인 불가 (C-21) |
| `MCP_ENABLED` | `false` | `true`이면 `/api/mcp` 제공. 기존 JWT가 필요한 네이티브 MCP 클라이언트용 |
| `FILE_URL_SECRET` | 개발용 값 | 이미지 URL 서명 키 (32자 이상). **운영 필수 교체** |
| `GITLAB_URL` / `GITLAB_TOKEN` | (빈 값) | Step 3 GitLab 연동. 비면 GitLab 기능만 꺼짐 |
| `GITLAB_WEBHOOK_SECRET` | (빈 값) | Webhook Secret token. 비면 Webhook 거부 |
| `GITLAB_DEFAULT_BRANCH` | `develop` | 스캔 대상 브랜치 기본값 |

## API

모든 API는 `Authorization: Bearer <accessToken>` 필요 (C-22). 예외: 헬스체크, 회원가입, 로그인, 서명된 파일 URL.
에러는 `{ "error": { "code", "message" } }` (`ErrorCode`).

| Method | Path | 설명 |
|---|---|---|
| GET | `/api/health` | 공개 |
| POST | `/api/auth/signup` | `{loginId, password, displayName}` → 회원. **첫 가입자는 ADMIN** |
| POST | `/api/auth/login` | `{loginId, password}` → `{accessToken, tokenType, expiresIn}` |
| GET | `/api/auth/me` | 내 정보 |
| GET | `/api/admin/users?status=PENDING` | (ADMIN) 회원 목록 |
| POST | `/api/admin/users/{id}/approve` | (ADMIN) 승인 |
| GET | `/api/documents` | 문서 목록 (핀 개수, 썸네일, 처리 상태) |
| POST | `/api/documents/uploads` | 웹 신규 문서 비동기 접수: multipart `title` + `files`(이미지/PDF/PPTX 혼합, 순서 = 페이지 순서) → `202 {docId, processingStatus: "PENDING"}` |
| POST | `/api/documents` | 동기 문서 생성: 동일한 multipart → `201` 문서 상세. 선택 `?requireSearchable=true`: 추출한 텍스트가 없으면 `422 OCR_REQUIRED`, 문서 미등록 |
| GET | `/api/documents/{DOC-n}` | 문서 + 페이지 + `processingStatus` + `processingError` |
| POST | `/api/documents/{DOC-n}/pages` | multipart `files` → 맨 뒤에 페이지 추가 |
| PATCH | `/api/documents/{DOC-n}` | `{title}` |
| DELETE | `/api/documents/{DOC-n}` | soft delete |
| GET | `/api/documents/{DOC-n}/specs?page=N` | 핀 목록 |
| POST | `/api/documents/{DOC-n}/specs` | `{pageNumber, name, description, position{x1,y1,x2,y2}}` → 핀 |
| GET | `/api/specs/{SPEC-n}` | 핀 메타데이터 (**Step 2/3 계약**, 삭제돼도 `deleted: true`로 응답) |
| PATCH | `/api/specs/{SPEC-n}` | 보낸 필드만 수정 (`description: ""`이면 지움) |
| DELETE | `/api/specs/{SPEC-n}` | soft delete |
| GET | `/api/files/{key}?exp&sig` | 페이지 이미지. 헤더 대신 **URL 서명**으로 보호 (API 응답의 imageUrl 사용) |
| GET | `/api/specs/{SPEC-n}/links` | 연결된 코드 (Step 3 GitLab 스캔 결과, GitLab 줄 URL 포함) |
| POST | `/api/gitlab/webhook` | GitLab Push Hook. 로그인 대신 `X-Gitlab-Token` 검사 (`gitlab-sync/README.md`) |
| GET | `/api/admin/gitlab/projects` | (ADMIN) 스캔 대상 프로젝트·상태 |
| POST | `/api/admin/gitlab/projects` | (ADMIN) `{path, branch?}` 등록 + 전체 스캔 |
| POST | `/api/admin/gitlab/projects/{id}/scan` | (ADMIN) 전체 재스캔 |
| GET | `/api/spaces/favorites` | 내 자주 쓰는 Space 목록 `[{id, title}]`, 최근 등록순 |
| PUT | `/api/spaces/{id}/favorite` | 등록, 본문 없이 호출 → `200 {id, title}`. 같은 Space를 재등록해도 순서는 유지되며, 없는 Space는 `404` |
| DELETE | `/api/spaces/{id}/favorite` | 내 등록 해제 → `204` (이미 해제된 경우 포함) |

### 웹 문서의 페이지 준비

- 접수 응답의 `Location`은 `/api/documents/{DOC-n}`이다. 목록과 상세의 `processingStatus`는 `PENDING`, `PROCESSING`, `READY`, `FAILED` 중 하나다. 페이지와 검색용 텍스트가 함께 커밋될 때 `READY`가 되며, 실패 이유는 상세의 `processingError`에만 제공한다.
- Flyway V11에서 기존 문서는 `READY`로 유지된다. 원본은 `STORAGE_ROOT/document-uploads`에 임시 보관하고 성공 또는 실패 뒤 정리한다. 서버가 처리 도중 종료되면 작업의 10분 점유가 만료된 뒤 같은 DB·파일 저장소를 사용하는 서버가 다시 인수한다.
- 컨테이너에서도 DB와 `STORAGE_ROOT`를 함께 보존해야 한다. 실패한 문서는 목록에서 삭제하고 파일을 확인한 뒤 다시 올릴 수 있다. MCP Skill의 동기 업로드와 준비된 문서에 페이지를 추가하는 API는 그대로 사용한다.

### Space 본문과 댓글

- `GET /api/spaces/{id}`는 `blocks`, Markdown 내보내기 `body`, `title`, `roles`, `revision`을 반환한다. 블록 기본 형태는 `{id, type, text}`이며, 제목에는 `level`, 번호 목록에는 선택적인 `start`, 코드에는 `language`, SPEC 카드에는 선택적인 `label`이 추가된다(`SPEC`의 `text`는 `SPEC-n`). 블록 내 `\n`은 읽기 화면에서 같은 블록 안의 줄바꿈이다.
- `POST /api/spaces`는 `body` 또는 `blocks` 중 하나를 받는다. `PUT /api/spaces/{id}`는 `title`, `roles`, `blocks`, `revision`을 받는다. 같은 블록의 ID는 편집하거나 옮길 때 유지하고 복제나 카드의 SPEC 교체에는 새 UUID를 쓴다. `POST /api/spaces/parse-markdown`은 `{markdown}`을 새 블록으로 변환하며 저장하지 않는다.
- `GET /api/spaces/{id}/discussions`는 스레드와 답글을 조회한다. 같은 경로에 `POST {blockId, body}`로 스레드를 만든다(`blockId: null`이면 Space 전체). `PATCH /{discussionId}`에 `{resolved}`로 해결·다시 열기, `POST /{discussionId}/comments`에 `{body}`로 답글, `PATCH`/`DELETE /{discussionId}/comments/{commentId}`로 본인 댓글을 수정·삭제한다.
- Flyway V7~V9는 기존 Markdown을 블록 JSON으로 전환하고, V10은 본문 revision과 독립적인 스레드·댓글 테이블을 추가한다.

## MCP와 Skill (T1-21/22)

### 로컬 연결

1. MariaDB를 준비하고 `web/server`에서 실행한다. Flyway V4가 `page_search` 테이블을 생성한다.

   ```powershell
   $env:MCP_ENABLED = 'true'
   .\gradlew.bat bootRun --args='--spring.profiles.active=local'
   ```

2. `POST /api/auth/login`에 기존 계정의 `loginId`, `password`를 보내고, 응답의 `accessToken`을 MCP 클라이언트 환경에 전달한다. 연결 방식은 **Streamable HTTP**, URL은 `http://localhost:8085/api/mcp`, 헤더는 `Authorization: Bearer <accessToken>`이다. `401`이면 토큰 유무·만료 여부를 확인한다. 브라우저에서 `Origin`을 보낸 요청은 허용하지 않으므로 네이티브 클라이언트로 연결한다.
3. [`devpbara-spec` Skill](../../skills/devpbara-spec/SKILL.md) 폴더를 에이전트가 읽는 Skill 경로에 둔다. 에이전트가 새 PDF를 업로드하는 경우, 같은 서버 주소와 토큰을 셸 환경(`DEVPBARA_SERVER_URL`, `DEVPBARA_ACCESS_TOKEN`)에도 전달한다. 또는 웹에서 PDF를 먼저 올리고 `DOC-n`만 알려준다.
4. 예: “`DOC-12`에서 주문 취소 요구사항을 찾아 SPEC 찍어줘.” 웹에서 반환된 `viewerUrl`을 열어 실제 페이지와 핀 영역을 확인한다. 로컬 개발 기본값은 `PUBLIC_BASE_URL=http://localhost:5173`이므로 웹 뷰어는 해당 주소에서 실행돼 있어야 한다.

Space를 읽고 작성하려면 [`devpbara-space`](../../skills/devpbara-space/SKILL.md), Git에서 변경 연결을 읽거나 갱신하려면 [`devpbara-change-links`](../../skills/devpbara-change-links/SKILL.md)도 설치한다.

HTML처럼 직접 올릴 수 없는 기획서는 Skill이 변환 경로를 안내한다. 문구 검색에는 텍스트가 포함된 PDF를 사용하고, 화면 배치를 보존하려면 PNG 캡처를 웹에서 올린 뒤 `DOC-n`과 페이지 번호로 이어갈 수 있다.

VS Code의 **Copilot**을 쓰는 경우, [공식 MCP 설정 형식](https://code.visualstudio.com/docs/agents/reference/mcp-configuration#_portable-configuration)에 맞춘 연결 예시는 다음과 같다. `DEVPBARA_ACCESS_TOKEN`은 Copilot이 실행되는 환경에 설정하고 실제 토큰을 설정 파일에 적지 않는다.

```json
{
  "mcpServers": {
    "devpbara": {
      "type": "http",
      "url": "http://localhost:8085/api/mcp",
      "headers": { "Authorization": "Bearer ${DEVPBARA_ACCESS_TOKEN}" },
      "tools": ["*"]
    }
  }
}
```

### 도구와 검색 상태

| 도구 | 입력 | 결과 |
|---|---|---|
| `get_document` | `docId` | 제목과 `coverage`(검색 상태, 전체 페이지 수, 검색 가능 페이지 번호) |
| `search_document` | `docId`, `query` | `coverage`와 페이지 번호·발췌 최대 5개 |
| `get_page_image` | `docId`, `pageNumber` | 페이지 JPEG 미리보기와 서명된 원본 이미지 URL |
| `list_specs` | `docId`, `pageNumber` | 해당 페이지의 기존 핀 목록. 같은 핀이 있으면 ID와 `viewerUrl` 재사용 |
| `create_spec` | `docId`, `pageNumber`, `name`, 선택 `description`, `position` | 새 SPEC의 ID와 `viewerUrl`. 페이지는 1부터, 박스는 전체 페이지 왼쪽 위 기준 `x1,y1,x2,y2`를 `0~1`로 전달 |
| `get_spec` | `specId` | SPEC 제목, 설명, 문서·페이지, 하이라이트 위치, `viewerUrl`, 삭제 여부 |
| `list_spaces` | 선택 `query`, `specId`, `offset` | 제목·공유 URL과 해당 SPEC의 명시적 역할. 최대 30개와 `nextOffset` |
| `get_space` | `spaceId` | `{space, url}`. `space`는 ID가 있는 `blocks`, 내보내기 `body`, 역할, `revision` 포함 |
| `list_related_changes` | `target` (`SPEC-n` 또는 `SPACE-<UUID>`) | 해당 ID에 직접 연결된 공유 GitLab 변경, MR 상태와 브랜치 반영 여부, `configured`, `partial` |
| `create_space` | `input: {title, body 또는 blocks, roles}` | 생성된 `{space, url}`. `roles`는 `{specId, role: "REFERENCE" 또는 "IMPLEMENTATION"}` 배열 |
| `update_space` | `spaceId`, `input: {title, blocks, roles, revision}` | 저장된 `{space, url}`. 블록 ID를 유지하고 기존 `revision`이 바뀌었으면 충돌을 반환 |
| `parse_space_markdown` | `markdown` | 쓰기 없이 새 ID가 있는 블록 배열 생성 |

Space 본문의 SPEC 링크는 `[[spec:SPEC-12|표시 이름]]` 또는 `[[spec:SPEC-12]]`, 본문에 보이는 카드는 독립된 줄의 `![[spec:SPEC-12]]`로 적는다. 쓰기 도구를 호출한 경우에만 Space 수정이 반영된다. 미푸시 커밋과 `.devpbara/changes/` 쓰기는 저장소에 접근하는 클라이언트의 역할이다.

문서 검색은 새로 업로드하거나 추가한 PDF에서 추출한 페이지 텍스트를 사용한다. 기존 문서는 원본 PDF가 저장되어 있지 않아 자동 색인하지 않는다. 기존 문서의 페이지 번호를 알고 있으면 검색 없이 이미지 조회와 핀 생성은 가능하다. 검색 결과가 없는 경우와 검색 가능한 텍스트가 없는 경우는 별도로 표시한다.

실제 PDF와 MCP 클라이언트의 [수동 확인 절차](../../tasks/step1/T1-22-mcp-spec-skill.md#수동-확인-절차)는 작업 문서에 있다.

## 패키지

```
com.devpbara
├── common/config          AppProperties(devpbara.*), Clock
├── common/error           ErrorCode, BusinessException, 전역 예외 처리
├── common/security        SecurityConfig(JWT 검증), AuthProperties, LoginUser
├── common/health          GET /api/health
├── auth/                  회원가입·로그인, TokenIssuer(I/F)
├── user/                  회원 도메인, 관리자 승인 API
├── document/              문서·페이지, 업로드(PageImageConverter)
├── mcp/controller          페이지 검색·이미지·SPEC 도구 (Spring AI)
├── spec/                  핀
├── file/                  서명된 파일 URL 발급·제공
├── gitlab/                Step 3: GitLab 프로젝트·스캔·Webhook·연결된 코드
├── infrastructure/        storage(로컬 디스크), pdf(PDFBox), pptx(POI), image(형식·크기 판별), jwt(발급), gitlab(API 클라이언트)
└── devdata                local 프로필 샘플 데이터
```

## 데이터 모델 요약 (T1-02)

- `documents.id` = `DOC-{id}`, `specs.id` = `SPEC-{id}` — DB 시퀀스(`document_seq`, `spec_seq`)로 저장 전에 발급
- `pages`: `(document_id, page_number)` 유니크, 추가만 가능
- `page_search`: 추출 텍스트가 있는 페이지에만 저장. `pages`에 `(document_id, page_number)` 복합 FK
- `specs` → `pages` 복합 FK, 좌표 0~1 CHECK 제약, soft delete(`deleted_at`)
- 근거는 [`tasks/JUDGMENTS.md`](../../tasks/JUDGMENTS.md) T1-02 항목
