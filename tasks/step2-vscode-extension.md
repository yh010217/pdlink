# Step 2 — VS Code Extension

> **세부 기획·task로 분리됨 (2026-10-15)** → [`step2/00-overview.md`](step2/00-overview.md). 이 파일은 초기 개요 기록용.

## 초기 개요 (참고)
코드 주석의 `@spec` (Step 1 주석 템플릿 URL 또는 ID)을 인식해 CodeLens 표시, hover/클릭 시 사이드 패널에 기획서 이미지(하이라이트 영역) 표시. JetBrains는 Step 4에서 이식.

## MVP 이후 후보
- Hover 이미지 영역 크롭 / 박스 표시 (서버에 서명 URL 크롭 API 필요: `GET /api/specs/{id}/crop.png?exp&sig` 등)
- 스펙 검색 → 주석 자동 삽입 (명령 / 자동완성)
- 마켓플레이스 배포 (현재 `.vsix` 팀 배포)
- 외부 Webview에서 API 직접 호출 시 CORS (현재 확장은 Node에서 호출하므로 불필요)
