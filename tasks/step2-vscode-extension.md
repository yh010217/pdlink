# Step 2 — VS Code Extension (단방향 참조: 코드 → 기획서)

> 세부 기획 없음. 참조용 개요. Step 1 완료 + 팀 피드백 후 task 분리.

## 목표
코드 주석의 `@spec-id: SPEC-xxx` (또는 Step 1 주석 템플릿 URL)를 인식해 CodeLens 아이콘 표시, hover/클릭 시 사이드 패널에 기획서 이미지(하이라이트 영역) 표시.
JetBrains는 구조가 달라 VS Code로 먼저 프로토타이핑.

## 기능 후보
- 주석 파싱: Step 1 T1-09 템플릿과 같은 패턴 (`@spec(?:-id)?:` + ID 또는 `/view/SPEC-n` URL)
- CodeLens: `📄 SPEC-1042 장바구니 쿠폰 중복 적용 제한`
- Hover(Markdown Tooltip): `GET /api/specs/{id}` → name, description, 페이지 이미지(가능하면 영역 크롭)
- 클릭 → Webview 사이드 패널에 Step 1 embed 모드(T1-11) iframe
- 설정: 서버 URL, (필요 시) 인증 토큰
- 캐싱: 같은 ID 반복 조회 방지

## Step 1에 대한 요구 (지금 지켜야 할 것)
- `GET /api/specs/{specId}` 계약 JSON 유지 (`step1/00-overview.md`)
- 주석 포맷을 바꾸면 파서도 같이 바뀌어야 함 → D-06에서 고정
- embed 모드 + iframe 허용 헤더 (T1-11)
- (선택) 영역 크롭 이미지 API: `GET /api/specs/{id}/crop.png` — hover 미리보기용

## 미정
- Hover 이미지: 전체 페이지 + 박스 vs 크롭
- 인증 방식 (D-02와 연동)
- (JetBrains는 Step 4로 확정 — `step4-intellij-plugin.md`)
