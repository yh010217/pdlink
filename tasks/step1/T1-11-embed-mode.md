# T1-11 Embed(iframe) 모드 — Step 2 대비

- 우선순위: P2 (Step 2 착수 직전)
- 의존: T1-10
- 상태: ⚪

## 할 일
- [ ] `?embed=1` (또는 `/embed/{specId}`) — 헤더/목록 패널 숨긴 최소 UI, 읽기 전용
- [ ] iframe 허용 헤더: `X-Frame-Options` / CSP `frame-ancestors` 설정 (VS Code webview, IntelliJ JCEF 출처 고려)
- [ ] `postMessage` 인터페이스 초안: 부모 → `goto(specId)`, 자식 → `ready`, `specChanged`
- [ ] 다크 테마 대응 (IDE 테마와 어울리게, `?theme=dark`)

## 완료 기준
- 별도 HTML에서 iframe으로 띄워 특정 스펙 하이라이트 확인

## 작업 메모
