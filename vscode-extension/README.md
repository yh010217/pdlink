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
| DEV-P-BARA: 주석 인덱스 다시 만들기 | 선택한 Git 저장소의 저장된 소스를 다시 검색 |

## 설정

| 키 | 기본값 | 설명 |
|---|---|---|
| `devpbara.serverUrl` | `http://localhost:8085` | 서버 주소. 개발 중 FE 개발 서버를 쓰면 `http://localhost:5173` |
| `devpbara.codeLens.enabled` | `true` | CodeLens 표시 |
| `devpbara.hover.showImage` | `true` | 호버에 페이지 이미지 |

## 코드 수정 없이 연결하기 (매핑 파일)

1. 연결할 Java / JS / TS / Python 파일에서 우클릭 → **DEV-P-BARA: 이 위치를 SPEC에 연결**.
2. 선언 목록에서 클래스·메서드·함수·필드(또는 파일 전체)를 고르고 SPEC ID를 입력합니다.
3. 스펙 이름을 확인하고 메모(선택)를 입력하면 워크스페이스 루트의 `.devpbara/{언어}.json`에 저장됩니다.
   같은 언어 파일이 여러 개면 저장할 파일을 고릅니다 (`java.payment.json` 등).
4. 선언 위 CodeLens를 클릭하면 연결 목록이 나옵니다. **패널에서 보기 / 연결 삭제**를 고를 수 있습니다.
5. 탐색기의 **DEV-P-BARA 연결** 트리에서 SPEC별 연결을 봅니다. 위치 클릭 → 코드로 이동, 휴지통 → 연결 삭제.

```json
{
  "version": 1,
  "links": [
    { "spec": "SPEC-104", "file": "src/order.py", "symbol": "OrderService.create" }
  ]
}
```

- 언어 선택: `.devpbara/java.json`, `js.json`, `ts.json`, `python.json` 중 필요한 파일만 둡니다.
- 매핑 파일은 Git에 커밋해 공유합니다. 기존 `@spec` 주석과 병행됩니다.
- 파일·심볼 이름 변경으로 연결이 끊어지면 트리에 경고가 나오고, Problems 패널에서 매핑 파일의 문제를 확인할 수 있습니다. 깨진 연결 클릭 → 매핑 파일.
- 편집 중인 코드와 매핑 파일도 반영하며, 파일 이동·시그니처 변경의 자동 수정은 하지 않습니다.
- Java 메서드는 오버로드가 없으면 `OrderService#cancel`처럼 괄호 없이 저장합니다. 전체 규칙: `tasks/spec-link-file-format.md`.

## 주석 파일 인덱스

- Git 저장소를 열고 Java·JS·TS·Python 소스를 저장하면, 인식된 `@spec`이 있는 파일의 경로만 저장소 루트의 `.devpbara/comment-index.json`에 기록합니다. 마지막 주석을 제거해 저장하거나 VS Code에서 파일·폴더 이름을 바꾸거나 삭제하면 인덱스에도 반영됩니다. 로그인은 필요 없습니다.
- 최초 사용이나 터미널·다른 편집기에서 파일을 옮긴 뒤에는 명령 팔레트에서 **DEV-P-BARA: 주석 인덱스 다시 만들기**를 실행하세요. 중첩 저장소를 재구성하려면 그 저장소 안의 파일을 먼저 열거나 해당 저장소를 워크스페이스에 추가하세요. 재구성은 Git 메타데이터, 의존성, 빌드 산출물, 중첩 저장소와 심볼릭 링크를 건너뜁니다.
- 소스와 인덱스 변경을 함께 검토해 Git에 커밋·Push하세요. 인덱스를 편집 중이거나 JSON 오류가 있으면 자동 갱신이 중단됩니다. 편집을 마치거나 오류를 고친 뒤 소스를 다시 저장하거나 인덱스를 재구성하세요.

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
