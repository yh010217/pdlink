# devpbara-client (web FE)

Vite + React 19 + TypeScript + React Router. 아키텍처는 **FSD 경량 적용** (C-16).

## 실행

```powershell
npm install
npm run dev      # http://localhost:5173  (/api → http://127.0.0.1:8085 프록시)
npm run build    # 타입체크 + 빌드
npm run lint
npm run format   # prettier
```

BE(`web/server`)를 같이 띄운 뒤 `/login`에서 회원가입 → 로그인. **첫 가입자는 관리자**가 된다.
모든 화면은 로그인 필요 (C-22).
개발 서버는 IPv4 루프백(`127.0.0.1`)에서 수신한다. 같은 PC의 브라우저와 IntelliJ 플러그인에서 `http://localhost:5173`으로 접속한다.

## 구조 (FSD)

```
src/
├── app/       진입점(main.tsx), 라우터, RequireAuth(로그인 가드), RootLayout, 디자인 토큰(tokens.css), 전역 스타일(index.css)
├── pages/     라우트 단위 화면
│              login · document-list · document-viewer · spec-redirect(/view/:specId) · not-found
├── widgets/   app-sidebar(좌측 내비, 접기) · page-viewer(세로 스크롤 + 핀 오버레이) · page-toc(뷰어 목차)
│              spec-side-panel(핀 목록)
├── features/  auth(로그인·가입) · upload-document(새 문서·페이지 추가) · create-spec(박스 그리기·입력)
│              edit-spec(수정·삭제) · copy-spec(ID/링크/주석 복사) · view-code-links(문서 카드 "코드 확인")
├── entities/  user(API·로그인 상태) · document(API·타입) · spec(API·타입·링크/주석 문자열)
└── shared/    api(fetch/업로드 래퍼, 토큰 보관) · lib(복사, 붙여넣기, 포맷, 저장되는 on/off) · ui(Modal, toast, 아이콘)
```

자주 바꿀 곳
- 주석 템플릿 포맷(D-06): `entities/spec/links.ts`
- 색상·글꼴·반경·그림자·치수: `app/tokens.css` (규칙은 루트 `DESIGN.md`, 구조는 그 §7). `index.css`에 HEX를 직접 쓰지 않는다
- 버튼: `.btn`(Outline 기본) · `.btn--ghost` · `.btn--brand`(대표 행동 하나) · `.btn--selected`(켜진 토글) · `.btn--danger` — 파란 채움 버튼 없음
- 뷰어 페이지 최대 폭: `tokens.css`의 `--sheet-max-width`

단축키 (뷰어): `←/→` 페이지 이동 · `P` 핀 추가 모드 · `Esc` 모드 종료/창 닫기 · `Ctrl+V` 페이지 추가 · 입력창에서 `Ctrl+Enter` 저장

규칙
- import는 위 → 아래 레이어 방향으로만 (`app → pages → widgets → features → entities → shared`). 같은 레이어 slice끼리 import 금지
- slice는 `index.ts`(public API)로만 import — ESLint `no-restricted-imports`로 검사 (`@/features/x/내부파일` 금지)
- 폴더는 필요할 때 만든다. 파일 1~2개면 `ui/`, `model/` 같은 segment 없이 slice 바로 아래 둔다
- 어디 둘지 애매하면 쓰는 쪽(위 레이어)에 먼저 두고, 재사용이 생기면 아래로 내린다
- 경로 별칭: `@/` = `src/`

## 라우트

| 경로 | 화면 | Task |
|---|---|---|
| `/` | 문서 목록 + 업로드 | T1-05 |
| `/docs/:docId?page=N&highlight=SPEC-x` | 문서 뷰어 (좌측 목차 + 세로 스크롤) | T1-06, T1-15 |
| `/view/:specId` | 딥링크 → 뷰어로 이동 | T1-10 |
| `/login` | 로그인 | T1-14 |
