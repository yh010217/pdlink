# DB 관계와 데이터 소유권

[목차](README.md) · **Flyway V1~V4 기준**. 이해에 필요한 주요 컬럼만 표시한다.

## 1. 실제 외래 키 관계

```mermaid
erDiagram
    users o|--o{ documents : "created_by"
    users o|--o{ specs : "created_by"
    users o|--o{ users : "approved_by"
    documents ||--o{ pages : "document_id"
    pages ||--o{ specs : "document_id + page_number"
    pages ||--o| page_search : "document_id + page_number"
    gitlab_projects ||--o{ spec_links : "project_id"

    users {
        bigint id PK
        varchar login_id UK
        varchar password_hash
        varchar display_name
        varchar role "ADMIN / MEMBER"
        varchar status "PENDING / APPROVED"
        bigint approved_by FK "nullable"
    }
    documents {
        bigint id PK "공개 ID는 DOC-n"
        varchar title
        bigint project_id "nullable / reserved"
        bigint created_by FK
        datetime deleted_at "soft delete"
        bigint version "optimistic lock"
    }
    pages {
        bigint id PK
        bigint document_id FK "document_id + page_number is unique"
        int page_number "1-based"
        varchar image_key "FileStorage key"
        int width
        int height
    }
    page_search {
        bigint document_id PK, FK
        int page_number PK, FK
        mediumtext search_text
    }
    specs {
        bigint id PK "공개 ID는 SPEC-n"
        bigint document_id FK "composite FK to pages"
        int page_number FK "composite FK to pages"
        varchar name
        varchar description
        double x1
        double y1
        double x2
        double y2
        bigint created_by FK
        datetime deleted_at "soft delete"
        bigint version "optimistic lock"
    }
    gitlab_projects {
        bigint id PK "internal project ID"
        bigint gitlab_project_id UK "GitLab project ID"
        varchar branch
        varchar last_scanned_sha "last successful scan"
        datetime last_scanned_at
        varchar scan_status
        varchar scan_message
    }
    spec_links {
        bigint id PK
        bigint project_id FK
        bigint spec_id "logical reference / no FK"
        varchar file_path
        int line_number "1-based"
        varchar commit_sha
        varchar line_text
        datetime scanned_at
    }
```

- `DOC-n` / `SPEC-n`의 `n`은 각 테이블의 숫자 PK다. `document_seq` / `spec_seq`로 발급하며 재사용하지 않는다.
- `pages`의 `(document_id, page_number)`는 유일하다. `specs`는 이 조합을 참조하는 복합 FK를 가진다.
- `page_search`는 텍스트를 추출한 PDF 페이지에만 있으며, 이미지·핀 조회와 별도로 사용한다.
- **`spec_links.spec_id`에는 의도적으로 FK가 없다.** 존재하지 않거나 삭제된 SPEC을 코드에서 참조해도 기록할 수 있다.
- `documents.project_id`는 예약용 컬럼이며 `gitlab_projects.id`에 대한 FK가 아니다.
- 문서와 핀은 soft delete. 문서를 지워도 페이지 이미지·핀·코드 참조를 물리 삭제하지 않는다.
- 현재 `spec_links`는 주석 연결만 저장한다. 심볼·연결 유형·끊어진 매핑 상태는 T3-06의 확장 범위다.

## 2. JSON과 DB의 역할

| 데이터 | 원본 / 저장 위치 | 누가 변경하는가 |
|---|---|---|
| `@spec` 주석 | 개발 대상 저장소의 소스 파일 | 개발자 |
| 심볼 ↔ SPEC 연결 | `.devpbara/{언어}.json` | IDE의 연결 추가/삭제 또는 개발자 |
| 주석이 있는 파일 목록 | 주석 인덱스 JSON — **후속 설계** | IDE 자동 동기화 또는 개발자 |
| 주석의 실제 줄 번호·커밋 SHA | 뎁피바라 `spec_links` | 서버 스캐너 |
| 마지막 분석 성공 커밋 | 뎁피바라 `gitlab_projects.last_scanned_sha` | 서버 스캐너 |
| 발견한 미등록 파일의 추적 정보 | 뎁피바라 DB — **후속 설계, 저장 구조 미정** | 서버 스캐너 |
| 페이지 이미지 | 서버 로컬 디스크, DB에는 `image_key` | 문서 업로드 처리 |

서버는 GitLab의 JSON을 수정하거나 커밋·Push하지 않는다. GitLab API로 읽은 결과를 뎁피바라 DB에 저장한다.
주석 인덱스 JSON은 기존 심볼 매핑 JSON과 다른 역할이다. 후속 구현 계약은 [주석 인덱스 형식](../spec-comment-index-format.md)에 정리한다.

## 코드 근거

- [V1: 문서·페이지·핀·회원](../../web/server/src/main/resources/db/migration/V1__init_schema.sql)
- [V2: 회원 승인](../../web/server/src/main/resources/db/migration/V2__user_approval.sql)
- [V3: GitLab 프로젝트·주석 위치](../../web/server/src/main/resources/db/migration/V3__gitlab_links.sql)
- [V4: 페이지 검색 데이터](../../web/server/src/main/resources/db/migration/V4__page_search.sql)
