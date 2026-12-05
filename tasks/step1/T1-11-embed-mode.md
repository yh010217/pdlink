# T1-11 Embed(iframe) 모드 — Step 2 대비

- 우선순위: P2 (Step 2 착수 직전)
- 의존: T1-10
- 상태: ✅ (빌드 확인. iframe 동작 확인은 사용자 — `web/client/dev/embed-test.html`)

## 할 일
- [x] `/embed/view/{specId}` → `/embed/docs/{docId}?page&highlight` — 상단 바·목록 패널 없는 최소 UI, 읽기 전용(드래그·이동 불가), 선택한 핀 정보 + "웹에서 열기"
- [x] iframe 허용 헤더: X-Frame-Options 끄고 CSP `frame-ancestors` (기본 `'self' vscode-webview:`, `EMBED_FRAME_ANCESTORS`로 변경). IntelliJ JCEF는 iframe이 아니라 직접 로드 예정이라 해당 없음
- [x] `postMessage` 규약 (`shared/lib/embedBridge.ts`)
  - 부모 → 뷰어: `goto(specId)`, `setToken(accessToken, expiresIn)`, `setTheme(light|dark)` — `source: 'devpbara-host'`
  - 뷰어 → 부모: `ready`, `specChanged(specId)`, `spaceChanged(spaceId)`(T1-24), `loginRequired` — `source: 'devpbara'`
- [x] 다크 테마 (`?theme=dark` 또는 `setTheme`) — `:root[data-theme='dark']` 변수 덮어쓰기
- [x] 로그인(C-22): iframe 안에서 직접 로그인하거나, 익스텐션이 `setToken`으로 토큰 전달

## 완료 기준
- 별도 HTML에서 iframe으로 띄워 특정 스펙 하이라이트 확인 → `http://localhost:5173/dev/embed-test.html` (개발 서버 전용, 빌드 제외)

## 작업 메모
- 부모 출처를 미리 알 수 없어 `postMessage(…, '*')`. 보내는 값은 스펙 ID뿐, iframe 허용 출처는 서버 CSP로 제한
- 부모 메시지 수신은 `app/embedHost.ts`에서 앱 시작 시 등록 (로그인 화면에서도 `setToken`을 받아야 함)
- Vite 개발 서버로 FE를 띄우면 Spring 헤더가 붙지 않음 → CSP는 단일 jar 배포(T1-13)에서 적용됨
