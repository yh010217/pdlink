# Step 1 — 코어 서버 + 기획자용 웹 뷰어

## 목표

이미지(다중 업로드/클립보드 붙여넣기)·PDF·(후순위)PPT/Figma를 올리면 캐러셀로 보여주고, 마우스로 영역(Box)을 드래그해 포스트잇(고유 ID `SPEC-xxx`)을 발급하는 웹 서버.

익스텐션 없이도 개발자가 `// @spec: https://<host>/view/SPEC-104 (결제 예외처리)` 형태로 주석을 달고 Ctrl+클릭으로 기획서를 볼 수 있으면 성공.

## 범위

**포함 (MVP)**
1. 문서/이미지 뷰어 & 캐러셀 — 다중 이미지, PDF, 클립보드 붙여넣기
2. 영역 드래그 & 포스트잇 생성 — `name`, `description` 입력 후 저장
3. 고유 ID 발급 & 복사 — [ID 복사], [주석 템플릿 복사]
4. 딥링크 — `/view/SPEC-xxx` 접속 시 해당 영역으로 이동 + 영역 전체 및 주변을 잠시 강조 (C-50/51)

**후순위 (MVP 이후)**
- PPT/Word 변환, Figma 링크 import (T1-12)
- iframe embed 모드 (T1-11, Step 2 진입 전)

**제외**
- 코드 ↔ 스펙 연결 정보 (Step 3)
- IDE 연동 (Step 2)

## 도메인 모델 (T1-02 구현 기준 — 스키마 `web/server/.../db/migration/V1__init_schema.sql`)

```
Document  1 ── N  Page  1 ── N  Pin(Spec)

Document: docId(DOC-n = PK, document_seq), title, projectId?, createdBy?,
          createdAt, updatedAt, deletedAt?            ※ totalPages는 페이지 수로 계산
Page:     docId, pageNumber(1-base, 추가만), imageKey(FileStorage key), width, height
Pin:      specId(SPEC-n = PK, spec_seq 전역), docId, pageNumber,
          name(≤100), description?(≤2000), x1, y1, x2, y2 (0~1),
          createdBy?, createdAt, updatedAt, deletedAt?
User:     loginId, passwordHash, displayName, role   ※ 코드는 T1-14
```

- `x1 < x2`, `y1 < y2`로 저장 시 정규화 (드래그 방향 무관)
- `SPEC-n`/`DOC-n`은 재사용 금지 (C-03, C-11). 문서·핀 모두 soft delete
- `pageImageUrl`, `viewerUrl`은 저장하지 않고 응답 시 `PUBLIC_BASE_URL` + key로 조립 (JUDGMENTS J-02-05)

## 핀 메타데이터 API 응답 (계약 — Step 2/3 공용)

`GET /api/specs/{specId}` — `Authorization: Bearer <accessToken>` 필요 (C-22)

```json
{
  "specId": "SPEC-1042",
  "name": "장바구니 쿠폰 중복 적용 제한",
  "description": "타임세일 상품이 포함된 경우 등급 쿠폰은 비활성화 처리함",
  "document": {
    "docId": "DOC-55",
    "title": "2026_주문결제_화면정의서_v1.2",
    "pageNumber": 4,
    "totalPages": 15,
    "pageImageUrl": "https://.../api/files/documents/DOC-55/3f2a….png?exp=1760000000&sig=…"
  },
  "position": { "x1": 0.12, "y1": 0.35, "x2": 0.48, "y2": 0.60 },
  "viewerUrl": "https://.../docs/DOC-55?page=4&highlight=SPEC-1042",
  "deleted": false
}
```

- `description`은 없으면 `null`
- `pageImageUrl`: 서명된 URL. 헤더 없이 접근 가능하지만 **만료(1~2시간)** 있음 — 저장하지 말고 필요할 때 다시 조회
- `deleted`: 핀 또는 문서가 삭제됨 (2026-10-15 추가, C-11). 삭제돼도 나머지 정보는 응답
- 없는 ID: 404 `{ "error": { "code": "SPEC_NOT_FOUND", ... } }` / 토큰 없음·만료: 401 `UNAUTHORIZED`

## API 목록 (구현 기준 — 상세는 `web/server/README.md`)

인증: `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`, `GET|POST /api/admin/users…` (T1-14)
파일: `GET /api/files/{key}?exp&sig` (서명 검사, 로그인 불필요)

후속 인증 계획: [T1-20 클라우독 SSO](T1-20-cloudoc-sso.md), [아키텍처·도입 계획](../sso-integration-plan.md).
현재 API는 로컬 로그인 기반이며 SSO 시작·콜백·완료 경로는 아직 없다. 실제 규격과 운영 정책 확인 후 확장한다.


| Method | Path | 설명 | Task |
|---|---|---|---|
| GET | `/api/documents` | 문서 목록 | T1-03 |
| POST | `/api/documents` | 문서 생성 (이미지 N장 / PDF). `requireSearchable=true`일 때 검색용 텍스트가 없으면 `422 OCR_REQUIRED` | T1-03/21 |
| GET | `/api/documents/{docId}` | 문서 + 페이지 목록 | T1-03 |
| POST | `/api/documents/{docId}/pages` | 페이지 추가 (붙여넣기 등) | T1-03 |
| DELETE | `/api/documents/{docId}` | 문서 삭제 | T1-03 |
| GET | `/api/documents/{docId}/specs` | 문서 내 핀 목록 | T1-04 |
| POST | `/api/documents/{docId}/specs` | 핀 생성 → specId 발급 | T1-04 |
| GET | `/api/specs/{specId}` | 핀 메타데이터 (위 계약) | T1-04 |
| PATCH | `/api/specs/{specId}` | 핀 수정 (name/description/position) | T1-04 |
| DELETE | `/api/specs/{specId}` | 핀 삭제 (soft) | T1-04 |
| POST | `/api/mcp` | `MCP_ENABLED=true`에서 JWT 인증 기반 Stateless Streamable HTTP: 문서 검색·이미지·SPEC, Space 조회·저장, GitLab 변경 조회 | T1-21/26 |
| GET, POST | `/api/spaces` | Space 목록·작성 | T1-23 |
| GET, PUT | `/api/spaces/{id}` | 제목·블록·역할 조회 및 revision을 사용한 블록 갱신 (`body`는 Markdown 내보내기) | T1-23/28 |
| POST | `/api/spaces/parse-markdown` | `{markdown}`을 새 ID가 있는 블록으로 변환 (저장하지 않음) | T1-28 |
| GET, POST | `/api/spaces/{id}/discussions` | Space·블록 스레드 조회 및 생성 | T1-28 |
| PATCH | `/api/spaces/{id}/discussions/{discussionId}` | 해결·다시 열기 | T1-28 |
| POST, PATCH, DELETE | `/api/spaces/{id}/discussions/{discussionId}/comments…` | 답글 및 본인 댓글 수정·삭제 | T1-28 |
| GET | `/api/specs/{specId}/spaces` | 해당 SPEC을 참고하거나 구현 대상으로 삼는 Space | T1-23 |
| GET | `/api/specs/search?query=…` | SPEC 이름 부분 일치·ID 접두어로 활성 SPEC 검색, 최대 12개 (`specId`, `name`, `documentTitle`). 빈 검색어는 최신 ID 순 | T1-30 |
| GET | `/api/spaces/favorites` | 로그인 계정의 자주 쓰는 Space 목록 `[{id, title}]`, 최근 등록순 | T1-27 |
| PUT, DELETE | `/api/spaces/{id}/favorite` | 내 Space 즐겨찾기 등록·해제 (재호출 가능) | T1-27 |

## 화면 / 라우트 (초안)

| 경로 | 화면 |
|---|---|
| `/` | 문서 목록 + 업로드 |
| `/docs/{docId}?page=N&highlight=SPEC-x` | 좌측 목차 + 세로 스크롤 뷰어 + 핀 오버레이 + 우측 핀 목록 (C-35) |
| `/view/{specId}` | 짧은 공유 URL → 위 뷰어로 리다이렉트 (FE 처리) |
| `/spaces`, `/spaces/{id}` | Space 목록·리뷰용 공유 페이지 |
| `/spaces/favorites` | 사이드바 별표 메뉴로 여는 내 자주 쓰는 Space 목록 |
| `/embed/spaces/{id}` | IDE에서 사용하는 읽기 전용 Space |
| `/login?redirect=…` | 로그인 / 회원가입. 모든 화면은 로그인 필요 (C-22) |

Space 본문에서는 `[[spec:SPEC-n|표시 이름]]`을 링크로, 독립된 줄의 `![[spec:SPEC-n]]`을 보이는 카드로 사용한다. 웹과 IDE 모두 링크를 Ctrl로 가리킬 때 SPEC을 미리 보며, 링크·카드 클릭은 기획서 핀을 연다. 댓글 조회는 웹·IDE, 댓글 작성과 본문 편집은 웹에서 제공한다([T1-28](T1-28-space-block-review.md)).
웹 편집기의 **기획서에서 SPEC 선택**에서 여러 문서의 SPEC을 골라 일괄 삽입할 수 있다. 웹·IDE 읽기 화면은 **관련 기획서**, **구현 대상**, **참고 규칙**을 본문 위 ID 칩으로 표시하며 DOC·SPEC 칩 모두 Ctrl 미리보기를 제공한다([T1-29](T1-29-space-spec-picker.md)).
편집 중 `[[`·`![[`로 SPEC을 검색하거나 빈 문단에서 `/`로 유형을 고를 수 있다. 웹에서 블록 메뉴로 복사한 `/spaces/{id}?block={uuid}` 링크는 해당 블록으로 이동한다([T1-30](T1-30-space-block-shortcuts.md)).

## 완료 기준 (DoD)

- [ ] 이미지 여러 장 / PDF / 클립보드 붙여넣기로 문서 생성 가능
- [ ] 뷰어에서 페이지 이동(세로 스크롤, 좌측 목차 클릭, 키보드 ←→) — C-35
- [ ] 박스 드래그 → 팝업 → 저장 시 `SPEC-n` 발급, 새로고침 후에도 유지
- [ ] [ID 복사], [주석 템플릿 복사] 동작
- [ ] `/view/SPEC-n` 접속 → 해당 페이지 + 박스 하이라이트
- [ ] `GET /api/specs/{specId}`가 위 계약대로 응답
- [ ] 창 크기를 바꿔도 박스 위치가 이미지와 일치
