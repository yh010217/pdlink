# DEV-P-BARA (뎁피바라) — VS Code 확장 (Step 2)

코드의 `@spec` 주석을 인식해 기획서 영역(`SPEC-n`)을 보여줍니다.

```ts
// @spec: http://192.168.0.10:8085/view/SPEC-104 (결제 예외처리)
```

- **CodeLens**: 주석 위에 `SPEC-104 · 결제 예외처리` — 클릭하면 옆에 기획서 패널 (해당 페이지 + 박스 하이라이트)
- **호버**: 이름, 설명, 문서·페이지, 페이지 이미지, [패널에서 보기] [웹에서 열기]
- 주석 형식은 DEV-P-BARA 웹의 **[주석 복사]** 버튼이 만들어 준다 (인식 규칙: `tasks/spec-comment-format.md`)

## 설치 (팀 배포: .vsix)

1. `.vsix` 받기 (또는 아래 "개발"에서 직접 만들기)
2. VS Code → 확장(Ctrl+Shift+X) → `…` → **VSIX에서 설치…**
3. 설정 `DEV-P-BARA › Server Url` = 서버 주소 (예: `http://192.168.0.10:8085`)
4. 명령 팔레트(Ctrl+Shift+P) → **DEV-P-BARA: 로그인** (웹과 같은 계정)

상태 표시줄 오른쪽 `DEV-P-BARA` — 🔒이면 로그인 필요(클릭하면 로그인).

## 명령

| 명령 | 설명 |
|---|---|
| DEV-P-BARA: 로그인 / 로그아웃 | 토큰은 VS Code 보안 저장소(SecretStorage)에 보관, 12시간 유효 |
| DEV-P-BARA: 스펙 정보 새로고침 | 캐시(5분) 비우고 다시 조회 |
| DEV-P-BARA: 스펙 열기 (ID 입력) | `SPEC-104` 입력 → 패널 |

## 설정

| 키 | 기본값 | 설명 |
|---|---|---|
| `devpbara.serverUrl` | `http://localhost:8085` | 서버 주소. 개발 중 FE 개발 서버를 쓰면 `http://localhost:5173` |
| `devpbara.codeLens.enabled` | `true` | CodeLens 표시 |
| `devpbara.hover.showImage` | `true` | 호버에 페이지 이미지 |

## 개발

```powershell
cd vscode-extension
npm install
npm run build      # tsc → out/
npm test           # 주석 인식 테스트 (공통 예시표)
npm run package    # devpbara-vscode-0.1.0.vsix
```

VS Code에서 이 폴더를 열고 F5 → 확장 개발 호스트 창에서 동작 확인.

## 구조

```
src/
├── extension.ts      진입점: 명령·Provider 등록, 상태 표시줄
├── commentParser.ts  @spec 주석 인식 (순수 함수, 테스트 대상)
├── config.ts         설정 읽기
├── auth.ts           토큰 보관 (SecretStorage)
├── api.ts            서버 API (로그인, GET /api/specs/{id})
├── specCache.ts      조회 캐시
├── codeLens.ts       CodeLens
├── hover.ts          호버 미리보기
├── imageCache.ts     호버용 페이지 이미지를 확장 저장소에 받아 file: URI로 (호버 CSP가 http: 이미지를 막음)
└── specPanel.ts      기획서 패널 (Webview + embed iframe, 토큰·테마 전달)
```

- 서버 계약: `GET /api/specs/{specId}` (`tasks/step1/00-overview.md`), embed 메시지 규약: `web/client/src/shared/lib/embedBridge.ts`
- 계획/진행: `tasks/step2/`
