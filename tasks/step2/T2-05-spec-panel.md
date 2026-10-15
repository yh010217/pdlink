# T2-05 스펙 패널 (embed Webview)

- 우선순위: P0
- 의존: T2-04, T1-11
- 상태: ✅ (빌드 확인. 실제 VS Code 동작 확인은 사용자)

## 할 일
- [x] Webview 패널(옆 열)에 iframe `{serverUrl}/embed/view/{specId}?theme=…`
- [x] embed postMessage 중계: iframe `ready`/`loginRequired` → 확장 토큰을 `setToken`으로 전달, 다른 스펙 열기는 `goto`
- [x] VS Code 테마(밝음/어두움) → `theme` 전달, 테마 바뀌면 `setTheme`
- [x] 패널 하나 재사용, 제목 = 스펙 ID
- [x] Webview CSP: 스크립트 nonce, `frame-src {serverUrl}`

## 완료 기준
- CodeLens 클릭 → 패널에 해당 페이지 + 박스 하이라이트 (로그인 상태 공유)

## 작업 메모
- 메시지 경로: 확장 → Webview(`source: 'devpbara-ext'`) → iframe(`devpbara-host`, 대상 출처 = 서버 origin) / iframe(`devpbara`) → Webview → 확장
- 서버가 Vite 개발 서버(5173)면 CSP 헤더 없음, 단일 jar(8085)면 `frame-ancestors 'self' vscode-webview:` 필요 (T1-11 기본값)
- 서버 주소를 바꾸면 패널을 닫음 (다음에 새 주소로 열림)
