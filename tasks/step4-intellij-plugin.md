# Step 4 — IntelliJ (JetBrains) Plugin

> 세부 기획 없음. 참조용 개요. **Step 3 완료 후** 진행. 팀에서 IntelliJ도 쓰기 때문에 추가.

## 목표
Step 2(VS Code)에서 검증한 기능을 IntelliJ 계열 IDE로 이식. 가능하면 Step 3의 "연결된 코드" 정보도 IDE에서 활용.

## 기능 후보 (VS Code 대응)
| VS Code (Step 2) | IntelliJ 대응 |
|---|---|
| 주석 파싱 | 같은 정규식 (Step 2 파서 규칙 재사용) |
| CodeLens | Inlay Hints / Line Marker (gutter 아이콘) |
| Hover Markdown Tooltip | Documentation provider / hover 팝업 |
| Webview 사이드 패널 | Tool Window + JCEF 브라우저에 `web/` embed 모드 로드 |
| 설정 | Settings 페이지 (서버 URL, 토큰) |

## Step 1~3에 대한 요구
- embed 모드는 JCEF에서도 동작해야 함 (T1-11: iframe 허용 헤더, `postMessage`, 다크 테마)
- API 계약 / 주석 포맷 변경 시 VS Code·IntelliJ 양쪽 파서 동시 수정

## 미정
- 지원 IDE 범위 (IntelliJ IDEA만 vs WebStorm 등 전 JetBrains)
- 최소 지원 플랫폼 버전
- 배포: 사내 플러그인 저장소 vs zip 수동 설치
