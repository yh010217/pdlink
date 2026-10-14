# T1-12 PPT 변환 / Figma 링크 import

- 우선순위: P2 (MVP 이후)
- 의존: T1-03
- 상태: ⚪

## PPT / Word
- [ ] 서버에서 PPTX/DOCX → PDF → 페이지 이미지 (예: LibreOffice headless) — 기존 PDF 파이프라인 재사용
- [ ] 변환은 시간이 걸리므로 비동기 작업 + 상태 표시(processing/done/failed)

## Figma
- [ ] Figma 링크 입력 → Figma REST API(`GET /v1/images/{fileKey}?ids=...`)로 프레임 PNG export
- [ ] Personal Access Token 또는 OAuth 필요 → 저장 방식 결정
- [ ] 링크의 `node-id` 있으면 해당 프레임만, 없으면 최상위 프레임 목록에서 선택
- [ ] 원본 링크 저장 → "Figma에서 열기" 버튼
- [ ] (추후) 재동기화: 디자인 변경 시 이미지 갱신 — 핀 위치 틀어짐 문제는 D-03과 함께

## 작업 메모
