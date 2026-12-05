# Step 2 — VS Code Extension (코드 → 기획서)

> 2026-10-15 사용자 "알아서 MVP로" → 에이전트가 범위 제안·확정. 판단 근거는 `tasks/JUDGMENTS.md` Step 2 섹션.

## 목표
코드의 `@spec` 주석(형식은 [`../spec-comment-format.md`](../spec-comment-format.md))을 인식해 CodeLens·호버로 기획 내용을 보여주고, 클릭하면 사이드 패널에 기획서 페이지(박스 하이라이트)를 띄운다.

## 범위

**포함 (MVP)**
1. 설정: 서버 주소 `devpbara.serverUrl`
2. 로그인/로그아웃 명령 — 모든 API 로그인 필요(C-22). 토큰은 VS Code SecretStorage
3. 주석 인식 → CodeLens `$(file-media) SPEC-104 · 이름` (삭제된 스펙·없는 ID·로그인 필요도 표시)
4. 호버: 이름, 설명, 문서 제목·페이지, 페이지 이미지(서명 URL), [패널에서 보기] [웹에서 열기]
5. 스펙 패널: Webview 안 iframe으로 embed 화면(T1-11), 토큰·테마 전달, 같은 패널 재사용(goto)
6. 조회 캐시 (5분), 수동 새로고침 명령

**제외 (MVP 이후)**
- 영역만 잘라낸 미리보기 이미지 (서버 API 추가 필요)
- 마켓플레이스 배포 — `.vsix` 파일로 팀 배포
- 주석 자동 삽입·자동완성 (스펙 검색 후 주석 넣기)

## 의존 (Step 1)
- `POST /api/auth/login`, `GET /api/specs/{specId}` 계약 (C-04, `00-overview.md`)
- embed 화면 `/embed/view/{specId}` + postMessage 규약 (`web/client/src/shared/lib/embedBridge.ts`)
- 서버 CSP `frame-ancestors 'self' vscode-webview:` (T1-11)

## 구조
`vscode-extension/` — TypeScript, 런타임 의존성 없음(VS Code API + Node 내장 fetch), `tsc`로 빌드, `@vscode/vsce`로 `.vsix` 패키징.

## Task

| ID | 작업 | 우선순위 | 상태 |
|---|---|---|---|
| [T2-01](T2-01-project-setup.md) | 프로젝트 셋업 & 패키징 | P0 | ✅ |
| [T2-02](T2-02-comment-parser.md) | 주석 인식 | P0 | ✅ |
| [T2-03](T2-03-auth-api.md) | 로그인 & API 클라이언트 & 캐시 | P0 | ✅ |
| [T2-04](T2-04-codelens-hover.md) | CodeLens & 호버 | P0 | ✅ |
| [T2-05](T2-05-spec-panel.md) | 스펙 패널 (embed Webview) | P0 | ✅ |
| [T2-06](T2-06-hover-page-image.md) | 호버 페이지 이미지 표시 (큰 이미지 빈칸 문제) | P2 | ⚪ 보류 |
| [T2-07](T2-07-mapping-resolver.md) | 매핑 파일 읽기 & 심볼 위치 찾기 | P0 | ✅ |
| [T2-08](T2-08-mapping-ui.md) | 매핑 표시 & 연결 추가/삭제 | P0 | ✅ (실제 IDE 확인 남음) |
| [T2-09](T2-09-comment-index.md) | 주석 파일 인덱스 자동 동기화 | P1 | ✅ (실제 IDE 확인 남음) |
| [T2-10](T2-10-change-links.md) | 커밋·MR 연결과 로컬 변경 조회 | P1 | ✅ (실제 IDE 확인 남음) |

[T1-24](../step1/T1-24-space-embed.md): 관련 Space를 기존 SPEC Webview에서 읽고, Space에 연결된 로컬 변경을 같은 패널에서 확인한다.

진행 순서: T2-01 → T2-02 → T2-03 → T2-04 → T2-05 (T2-06은 실사용 테스트에서 발견, 보류) → 매핑 파일(C-30): T2-07 → T2-08

T2-09는 소스 저장 시 [주석 파일 인덱스](../spec-comment-index-format.md)를 자동 갱신한다(C-39/40).
기존 주석·심볼 매핑과 병행하며 서버 T3-08 없이 동작한다. 현재 메서드명 호버의 다중 매핑 표시는 미구현이다.

## 완료 기준 (DoD)

후속 SSO 검토: [T1-20](../step1/T1-20-cloudoc-sso.md). 현재 아이디/비밀번호 로그인 외에 시스템 브라우저 → IDE의 1회용 토큰 전달 구현이 필요하며, 웹 SSO 지원만으로 IDE 지원이 완료되지 않는다.

- [ ] `.vsix` 설치 → 로그인 → `@spec` 주석 위에 CodeLens 표시, 호버에 이름·설명·이미지
- [ ] CodeLens 클릭 → 패널에 해당 페이지 + 박스 하이라이트
- [ ] 서버 주소만 바꿔 개발(5173)/배포(8085) 서버 모두 사용 가능
