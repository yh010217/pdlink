# T4-04 Code Vision & 호버 문서

- 우선순위: P0
- 의존: T4-02, T4-03
- 상태: ✅ (빌드 확인. 실제 IDE 동작 확인은 T4-06)

## 할 일
- [x] Code Vision(줄 위): `SPEC-104 · 이름` / 로그인 필요 / 없는 스펙 / 삭제됨 / 조회 실패 — 클릭 → Tool Window(T4-05) 또는 로그인·다시 시도
- [x] 캐시에 없으면 "불러오는 중…"으로 표시 후 조회 완료 시 다시 계산 (편집기 스레드에서 네트워크 대기 안 함)
- [x] 호버/Ctrl+Q 문서: 이름, 설명, 문서 제목·페이지, 페이지 이미지(서명 URL), [패널에서 보기] [웹에서 열기]
- [x] 설정으로 Code Vision·이미지 끄기

## 완료 기준
- 주석 위에 스펙 이름 표시, 호버에 서버 데이터 표시

## 작업 메모
- Code Vision: `DaemonBoundCodeVisionProvider`(데몬 백그라운드에서 계산) → 캐시만 보고(`peek`), 결과 도착 시 300ms 모아 `DaemonCodeAnalyzer.restart()`
- `Highlight: None`에서 로그인 전 항목이 남을 수 있다. 클릭 시 메모리의 로그인 상태를 다시 확인하고, 로그인되어 있으면 기획서 패널을 열고 새로고침을 요청한다.
- 문서: `platform.backend.documentation.targetProvider`(언어 무관, offset 기반) + `asyncDocumentation`(네트워크 대기)
- 페이지 이미지는 문서 창이 원격 URL을 직접 읽게 두지 않고 플러그인이 받아 가로 420px로 축소해 `images()`로 전달
- [패널에서 보기]는 `devpbara-open:SPEC-n` 링크 → `documentation.linkHandler`에서 Tool Window 열기
- **미확인**: 주석 위 마우스 호버로 문서가 뜨는지(플랫폼이 주석 위치에서 호버 문서를 요청하는지). 안 뜨면 Ctrl+Q로는 확인 가능 — T4-06에서 확인
- 2만 줄 초과 파일은 Code Vision 생략 (Step 2와 같음)
