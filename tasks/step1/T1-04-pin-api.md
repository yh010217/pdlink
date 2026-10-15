# T1-04 핀(Spec) CRUD + ID 발급 API

- 우선순위: P0
- 의존: T1-02
- 상태: ✅ (빌드 확인. API 호출 확인은 사용자)

## 할 일
- [x] `POST /api/documents/{docId}/specs` — body: `pageNumber, name, description, position{x1,y1,x2,y2}`
  - 좌표 검증: 0~1 범위, 정규화(min/max 정렬), 최소 크기 0.001 — `SpecPosition`
  - 없는 페이지면 `PAGE_NOT_FOUND`. `SPEC-n` 발급 후 계약 형식 전체 반환
- [x] `GET /api/documents/{docId}/specs?page=N` — 페이지별 필터 옵션
- [x] `GET /api/specs/{specId}` — **계약 JSON** (`00-overview.md`) + `deleted` 필드
  - `viewerUrl`은 `PUBLIC_BASE_URL` 기준 절대 URL, `pageImageUrl`은 서명된 절대 URL (만료 있음 — J-03-01)
  - 삭제된 핀/문서: 404 대신 `deleted: true` + 정보 유지 (C-11)
- [x] `PATCH /api/specs/{specId}` — name, description, position 수정 (보낸 필드만, description `""`은 지움)
- [x] `DELETE /api/specs/{specId}` — soft delete (멱등)
- [x] 에러 포맷 통일 (`{ error: { code, message } }`) — `GlobalExceptionHandler`, Security 401/403도 동일
- [ ] CORS: 추후 익스텐션/외부 호출 대비 — Step 2 착수 시 (현재 FE는 Vite 프록시/동일 출처라 불필요)

## 완료 기준
- 핀 생성 → `SPEC-n` 반환, `GET /api/specs/SPEC-n` 응답이 계약과 일치
- 동시 생성 시 ID 중복 없음 (DB SEQUENCE)

## 작업 메모
- 계약 변경: `deleted: boolean` 필드 추가 → `00-overview.md`, Step 2/3 문서에 반영
- 핀 수정 시 문서·페이지는 못 바꿈 (다른 페이지로 옮기려면 새로 생성)
- PATCH 응답도 계약 형식(Detail) — FE가 목록 갱신에 그대로 사용
