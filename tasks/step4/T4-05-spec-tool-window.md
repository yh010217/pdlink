# T4-05 스펙 Tool Window (JCEF embed)

- 우선순위: P0
- 의존: T4-04, T1-11
- 상태: ✅ (빌드 확인. 실제 IDE 동작 확인은 T4-06)

## 할 일
- [x] Tool Window "DEV-P-BARA"(오른쪽) 안 JCEF 브라우저, 호스트 페이지 안 iframe `{serverUrl}/embed/view/{specId}?theme=…`
- [x] embed postMessage 중계: `ready`/`loginRequired` → 플러그인 토큰을 `setToken`, 다른 스펙은 `goto`
- [x] IDE 테마(밝음/어두움) → `theme`, 테마 바뀌면 `setTheme`
- [x] 브라우저 하나 재사용(프로젝트별), 서버 주소가 바뀌면 새로 로드
- [x] JCEF 미지원 환경이면 웹 브라우저로 열기

## 완료 기준
- Code Vision 클릭 → Tool Window에 해당 페이지 + 박스 하이라이트 (로그인 상태 공유)

## 작업 메모
- 호스트 페이지 주소 `{serverUrl}/__devpbara_ide_host`를 JCEF 요청 핸들러가 가로채 플러그인 HTML로 응답 → 서버와 같은 출처라 CSP `frame-ancestors 'self'` 통과, **web 수정 없음** (J-4-05-01). `loadHTML()`은 file:// 출처가 되어 서버 CSP에 막히므로 사용 안 함
- 메시지: 플러그인 → `executeJavaScript(window.__devpbaraFromIde(...))` → iframe `postMessage(…, 서버 origin)` / iframe → 호스트 → `JBCefJSQuery` → 플러그인
- 페이지 `ready` 전 열기 요청은 호스트 페이지를 새로 로드, 이후는 `goto`
- iframe 안 로그인 필요 + 플러그인 토큰도 없음 → "로그인" 버튼 알림
- 새 창 링크(웹에서 열기 등)는 시스템 브라우저 (`setOpenLinksInExternalBrowser`)
- **미확인**: JCEF 요청 가로채기·JS 쿼리가 실제로 동작하는지 — T4-06에서 확인
