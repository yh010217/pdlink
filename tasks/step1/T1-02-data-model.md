# T1-02 데이터 모델 & 저장소

- 우선순위: P0
- 의존: T1-01
- 상태: ✅ (코드·마이그레이션 작성 완료. 실제 DB 적용 확인은 DB 생성 후 사용자 확인)

## 할 일
- [x] 테이블 설계: `users`, `documents`, `pages`, `specs` — `V1__init_schema.sql`
- [x] ID 발급 전략: MariaDB SEQUENCE(`document_seq`, `spec_seq`)로 저장 전에 발급, **번호 = PK** (내부 PK 분리 안 함 — JUDGMENTS J-02-01)
- [x] `specs` 좌표 컬럼 (`x1,y1,x2,y2` DOUBLE, 0~1·순서 CHECK 제약) + 도메인 `SpecPosition` 검증
- [x] soft delete 컬럼 (`deleted_at`) — specs(C-11), documents도 적용
- [x] 인덱스: `specs(document_id, page_number)`, `pages(document_id, page_number)` unique. spec 번호는 PK라 별도 unique 불필요
- [x] 페이지 이미지 메타: `width`, `height`, `image_key`(FileStorage key)
- [x] `project_id` nullable 컬럼 자리만 확보 — C-12
- [x] `users` 테이블 (JWT 인증용, C-09). 도메인/로그인 코드는 T1-14. `created_by` FK
- [x] 도메인 + 저장소 코드: `document`(Document, Page, DocId), `spec`(Spec, SpecPosition, SpecId) — Repository I/F + Impl + JpaEntity + Mapper
- [x] 시드: `local` 프로필에서 샘플 문서 1개(3페이지, PNG 생성)·핀 3개 — `devdata/SampleDataSeeder`

## 완료 기준
- 마이그레이션 적용/롤백 가능, 시드로 API 개발 바로 가능
  - 롤백: Flyway Community에 undo 없음 → 개발 중엔 DB 재생성으로 대체 (J-02-12)
  - DB 미생성이라 적용 자체는 미확인. `local` 프로필 첫 기동 시 확인 필요

## 작업 메모
- 판단 근거는 `tasks/JUDGMENTS.md` T1-02 섹션
- `ddl-auto=validate`가 엔티티↔스키마를 기동 시 검사함. 타입 불일치 위험을 줄이려고 TEXT 대신 VARCHAR(2000), 시간은 `LocalDateTime`↔`DATETIME(6)`
- Repository `save()`: 기존 엔티티는 조회 후 관리 상태에서 필드 갱신(dirty checking), 신규는 `@Version null`로 persist. 문서 페이지는 늘어난 것만 append
- `nextId()`는 트랜잭션 롤백돼도 번호를 돌려주지 않음 → 번호 건너뜀 가능 (재사용 금지 원칙엔 부합)
- 첫 DB 기동 시 확인할 것: Flyway V1 적용, Hibernate validate 통과, 시드 로그 `[seed] 샘플 문서 DOC-1 ...`, `data/storage/documents/DOC-1/page-*.png`
