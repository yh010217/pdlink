# T1-02 데이터 모델 & 저장소

- 우선순위: P0
- 의존: T1-01
- 상태: ⚪

## 할 일
- [ ] 테이블/컬렉션 설계: `documents`, `pages`, `specs` (모델은 `00-overview.md` 참고)
- [ ] ID 발급 전략
  - `DOC-n`, `SPEC-n` 각각 전역 시퀀스 (DB sequence 또는 카운터 테이블, 동시성 안전하게)
  - 내부 PK와 외부 노출 ID 분리할지 결정 (권장: 내부 PK + 표시용 `SPEC-n` 유니크 컬럼)
- [ ] `specs` 좌표 컬럼 (`x1,y1,x2,y2` float, 0~1 체크 제약)
- [ ] soft delete 컬럼 (`deleted_at`) — C-11
- [ ] 인덱스: `specs(doc_id, page_number)`, `specs(spec_id)` unique
- [ ] 페이지 이미지 메타: 원본 `width`, `height` 저장 (비율 계산/썸네일용)
- [ ] `project_id` nullable 컬럼 자리만 확보 — C-12, Step 3 대비
- [ ] `users` 테이블 (JWT 인증용, C-09) — 계정 생성 방식은 D-09. `specs.created_by` 연결
- [ ] 마이그레이션 작성 + 시드 데이터(샘플 문서 1개, 핀 2~3개)

## 완료 기준
- 마이그레이션 적용/롤백 가능, 시드로 API 개발 바로 가능

## 작업 메모
