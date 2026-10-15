# T1-04 핀(Spec) CRUD + ID 발급 API

- 우선순위: P0
- 의존: T1-02
- 상태: ⚪

## 할 일
- [ ] `POST /api/documents/{docId}/specs` — body: `pageNumber, name, description, position{x1,y1,x2,y2}`
  - 좌표 검증: 0~1 범위, 정규화(min/max 정렬), 최소 크기(너무 작은 박스 거부)
  - `SPEC-n` 발급 후 전체 메타데이터 반환
- [ ] `GET /api/documents/{docId}/specs?page=N` — 페이지별 필터 옵션
- [ ] `GET /api/specs/{specId}` — **계약 JSON** (`00-overview.md`) 그대로 응답
  - `viewerUrl`, `pageImageUrl`은 `PUBLIC_BASE_URL` 기준 절대 URL
  - 삭제된 스펙: 404 대신 `deleted: true` + 정보 유지 응답 고려 (C-11) — 필드 추가 시 계약(C-04) 변경이므로 Step 2/3 문서에도 표시
- [ ] `PATCH /api/specs/{specId}` — name, description, position 수정
- [ ] `DELETE /api/specs/{specId}` — soft delete
- [ ] 에러 포맷 통일 (`{ error: { code, message } }`)
- [ ] CORS: 추후 익스텐션/외부 호출 대비 설정 가능하게

## 완료 기준
- 핀 생성 → `SPEC-n` 반환, `GET /api/specs/SPEC-n` 응답이 계약과 일치
- 동시 생성 시 ID 중복 없음

## 작업 메모
