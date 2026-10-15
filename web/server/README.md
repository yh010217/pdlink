# devpbara-server (web BE)

Spring Boot 4.1 / Java 21 / Gradle / MariaDB / Flyway. 패키지 구조·규칙은 [`.claude/rules/be-architecture.md`](../../.claude/rules/be-architecture.md).

## 실행

```powershell
./gradlew.bat bootRun                                         # nodb 프로필 (DB 없이 기동)
./gradlew.bat bootRun --args='--spring.profiles.active=local' # 로컬 MariaDB 사용 + 샘플 데이터
./gradlew.bat build                                           # 빌드 + 테스트
```

| 프로필 | 용도 |
|---|---|
| `nodb` (기본) | DB 없이 기동. Flyway·JPA 메타데이터 접근 비활성. DB 쓰는 API는 호출 시 실패 |
| `local` | 로컬 MariaDB. 기동 시 Flyway 마이그레이션 적용, 문서가 없으면 샘플 문서 1개(3페이지)·핀 3개 생성 |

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
| `SERVER_PORT` | `8080` | |
| `PUBLIC_BASE_URL` | `http://localhost:5173` | viewerUrl 등 외부 노출 절대 URL 베이스 |
| `APP_TIME_ZONE` | `Asia/Seoul` | 시각 기록 기준 시간대 (서버 OS 시간대와 무관) |
| `STORAGE_ROOT` | `./data/storage` | 업로드 파일 루트 (Linux 배포 시 절대경로 지정) |
| `DB_URL` | `jdbc:mariadb://localhost:3306/devpbara` | |
| `DB_USERNAME` / `DB_PASSWORD` | `devpbara` / (빈 값) | |

## 패키지

```
com.devpbara
├── common/config          AppProperties(devpbara.*), Clock
├── common/error           ErrorCode, BusinessException
├── common/health          GET /api/health
├── document/              domain(Document, Page, DocId) · repository · mapper
├── spec/                  domain(Spec, SpecPosition, SpecId) · repository · mapper
├── infrastructure/storage FileStorage(I/F) + LocalFileStorage
└── devdata                local 프로필 샘플 데이터
```

## 데이터 모델 요약 (T1-02)

- `documents.id` = `DOC-{id}`, `specs.id` = `SPEC-{id}` — DB 시퀀스(`document_seq`, `spec_seq`)로 저장 전에 발급
- `pages`: `(document_id, page_number)` 유니크, 추가만 가능
- `specs` → `pages` 복합 FK, 좌표 0~1 CHECK 제약, soft delete(`deleted_at`)
- 근거는 [`tasks/JUDGMENTS.md`](../../tasks/JUDGMENTS.md) T1-02 항목
