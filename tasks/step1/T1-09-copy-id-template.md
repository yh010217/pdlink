# T1-09 ID 복사 / 주석 템플릿 복사

- 우선순위: P0
- 의존: T1-07, C-23(주석 포맷)
- 상태: ✅

## 할 일
- [x] [ID 복사] → `SPEC-1042`
- [x] [링크 복사] → `https://<host>/view/SPEC-1042` (현재 접속 origin 기준)
- [x] [주석 복사] → `// @spec: https://<host>/view/SPEC-1042 (장바구니 쿠폰 중복 적용 제한)` (C-23 확정)
  - Step 2 파서가 인식할 패턴(`@spec` / `@spec-id`)과 **반드시 일치**시킬 것 → `entities/spec/links.ts` 한 곳
  - ~~주석 기호 선택 옵션은 두지 않음 (C-23)~~ → **C-38**: [주석 복사]를 누르면 `// @spec`(Java·JS·TS) / `# @spec`(Python) 하위 버튼이 펼쳐짐
- [x] 복사 완료 토스트
- [x] Clipboard API 미지원/비보안 컨텍스트(http) 대비 fallback (textarea + execCommand)

## 완료 기준
- 버튼 한 번으로 코드에 바로 붙여넣을 수 있는 문자열이 복사됨

## 작업 메모
- Step 2/3 주석 파싱 정규식 초안: `@spec(?:-id)?:\s*(?:\S*/view/)?(SPEC-\d+)` — URL 형태와 ID 단독 형태 둘 다 수용
- 복사 버튼 위치: 핀 생성 직후 "발급됨" 창, 우측 패널에서 선택한 핀
- (C-38) 버튼 모양: 가로로 꽉 찬 Outline 버튼을 세로로 줄세움(`.action-list` / `.action-btn`, 아이콘 + 글자, 오른쪽에 보조 정보). 하위 버튼은 들여쓰기 + 왼쪽 선(`.action-sub`). 선택한 핀의 [수정]도 같은 목록 끝에
