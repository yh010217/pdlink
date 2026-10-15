# devpbara-client (web FE)

Vite + React 19 + TypeScript + React Router. 아키텍처는 **FSD 경량 적용** (C-16).

## 실행

```powershell
npm install
npm run dev      # http://localhost:5173  (/api → http://localhost:8080 프록시)
npm run build    # 타입체크 + 빌드
npm run lint
npm run format   # prettier
```

BE(`web/server`)를 같이 띄우면 상단 헤더에 "서버 연결됨"이 표시된다.

## 구조 (FSD)

```
src/
├── app/       진입점(main.tsx), 라우터, 레이아웃, 전역 스타일
├── pages/     라우트 단위 화면 — document-list, document-viewer, spec-redirect, login, not-found
├── widgets/   (필요 시) 여러 feature를 조합한 큰 UI 블록 — 예: carousel-viewer, spec-side-panel
├── features/  (필요 시) 사용자 행동 단위 — 예: upload-document, create-spec, copy-spec
├── entities/  (필요 시) 도메인 데이터 — document, page, spec, user (타입·API·작은 UI)
└── shared/    도메인 무관 공용 — api(client, health), ui, lib, config
```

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
| `/docs/:docId?page=N&highlight=SPEC-x` | 캐러셀 뷰어 | T1-06 |
| `/view/:specId` | 딥링크 → 뷰어로 이동 | T1-10 |
| `/login` | 로그인 | T1-14 |
