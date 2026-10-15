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

## Step 1 구현으로 확정된 것 (2026-10-15)
- **모든 API 로그인 필요 (C-22)** → 익스텐션은 `Authorization: Bearer <accessToken>`으로 호출해야 함. 토큰 획득 방식(로그인 커맨드로 아이디/비번 → `POST /api/auth/login`, SecretStorage 보관) 설계 필요. access token 12h, refresh 미도입(C-09)
- 계약 응답에 `deleted: boolean` 추가 (C-11) — 삭제된 스펙은 CodeLens/호버에 "삭제됨" 표시
- `pageImageUrl`은 **서명된 URL**(만료 1~2시간, 헤더 불필요) → Markdown 호버 `<img>`에 바로 사용 가능. 캐싱 시 만료 주의 (JUDGMENTS J-03-01)
- **embed 모드 준비됨 (T1-11)**: Webview iframe에 `{base}/embed/view/SPEC-n?theme=dark`. postMessage 규약은 `web/client/src/shared/lib/embedBridge.ts` — 부모→`goto`/`setToken`/`setTheme`, 뷰어→`ready`/`specChanged`/`loginRequired`. 서버 CSP `frame-ancestors 'self' vscode-webview:`
- 주석 포맷 확정 (C-23): `// @spec: {base}/view/SPEC-n ({name})`
- 외부(익스텐션) 호출용 CORS는 아직 미설정 (T1-04 메모) — VS Code 확장 Node 런타임에서 호출하면 CORS 무관, Webview에서 직접 호출하면 필요

## 미정
- Hover 이미지: 전체 페이지 + 박스 vs 크롭
- 토큰 획득/보관 UX (위 참고)
- (JetBrains는 Step 4로 확정 — `step4-intellij-plugin.md`)
