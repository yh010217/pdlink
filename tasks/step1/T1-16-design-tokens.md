# T1-16 디자인 시스템 적용 — DESIGN.md 컬러·CSS 토큰

- 우선순위: P1
- 의존: T1-15, C-34
- 상태: ✅ (빌드 확인. 화면 확인은 사용자)

## 할 일
- [x] `web/client/src/app/tokens.css` 신설: 팔레트(`--palette-*`) → 의미(`--color-*`, DESIGN.md §2 이름 그대로) → 컴포넌트(`--btn-*` `--pin-*` `--viewer-*` `--input-*`) 3단 + 글꼴·글자·굵기·반경·그림자·레이어·치수 스케일
- [x] `index.css` 전체를 토큰 참조로 정리 (HEX 직접 사용 제거)
- [x] 버튼 체계: `.btn`(Outline) · `.btn--ghost` · `.btn--brand` · `.btn--selected` · `.btn--danger`, 파란 채움 `.btn--primary` 제거 → 사용처 교체
- [x] 선택 상태(탭·분할 버튼·핀 카드·목차 썸네일) = 하늘색 배경 + interactive, 포커스 링, 비활성 색, 본문 링크 `.link`
- [x] 배경 흰색화 (뷰어 회색 바탕 → 흰색 + 페이지 경계선), 그림자 최소화
- [x] 핀 색: 주황 → Capy Brown, 선택·하이라이트 → interactive
- [x] 상태 칩(관리자 스캔)·토스트·배지를 의미 토큰으로
- [x] 다크 테마(embed) 값을 새 토큰 이름으로 이전
- [x] DESIGN.md §7 "구현" 추가 (파일·3단 구조·추가 토큰·버튼 클래스 사용처)

## 완료 기준
- `index.css`에 HEX 색 없음 (tokens.css에만)
- 화면 전체가 DESIGN.md 체크리스트(§6)를 만족

## 작업 메모
- 반투명이 필요한 값(핀 채움, 포커스 링, 모달 뒤 배경)은 rgba로 토큰화 — 원색이 바뀌면 같이 고쳐야 함 (tokens.css 주석에 원색 표기)
- 기획서 종이(`--viewer-sheet-bg`)와 브라운 위 글자(`--btn-brand-text`, `--pin-label-text`)는 다크 테마에서도 고정
- 여백(padding/gap)은 토큰화하지 않음 — 필요해지면 `--space-*` 추가
