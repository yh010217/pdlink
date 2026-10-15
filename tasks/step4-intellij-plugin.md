# Step 4 — IntelliJ (JetBrains) Plugin

> **세부 기획·task로 분리됨 (2026-10-15)** → [`step4/00-overview.md`](step4/00-overview.md). 이 파일은 초기 개요 기록용.

## 초기 개요 (참고)
Step 2(VS Code)에서 검증한 기능을 IntelliJ 계열 IDE로 이식. 가능하면 Step 3의 "연결된 코드" 정보도 IDE에서 활용.

| VS Code (Step 2) | IntelliJ 대응 |
|---|---|
| 주석 파싱 | 같은 정규식 (Step 2 파서 규칙 재사용) |
| CodeLens | Inlay Hints / Line Marker (gutter 아이콘) → **Code Vision**으로 결정 |
| Hover Markdown Tooltip | Documentation provider / hover 팝업 |
| Webview 사이드 패널 | Tool Window + JCEF 브라우저에 `web/` embed 모드 로드 |
| 설정 | Settings 페이지 (서버 URL, 토큰) |

## 결정된 미정 항목
- 지원 IDE 범위 → C-26 전 JetBrains IDE
- 최소 지원 플랫폼 버전 → C-27 2025.2
- 배포 → C-28 zip 수동 설치

## MVP 이후 후보
- Step 3 "연결된 코드"를 IDE에서 표시 (`GET /api/specs/{id}/links`)
- 사내 플러그인 저장소(`updatePlugins.xml`) 배포
