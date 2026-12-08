# T1-12 PPT 변환 / Figma 링크 import

- 우선순위: P2 (MVP 이후)
- 의존: T1-03
- 상태: 🟡 PPTX 완료 / Figma 보류(D-12)

## PPT / Word
- [x] 서버에서 PPTX → 슬라이드 이미지 (Apache POI XSLF, 가로 1920px PNG) — 기존 업로드 API(`files`)에 그대로 섞어서 올리면 됨. LibreOffice 대신 순수 Java (J-12-01)
- [ ] DOCX, 구형 PPT(.ppt) — 미지원. 필요하면 PDF로 저장해서 업로드 (POI는 DOCX 렌더링 불가, LibreOffice 설치 필요)
- [x] 웹의 신규 문서에서는 PDF와 같이 비동기 작업 + 상태 표시 ([T1-31](T1-31-async-document-upload.md)). 기존 동기 생성과 페이지 추가 API도 계속 제공한다.

## Figma — 보류 (D-12: Figma 토큰 사용 여부)
- [ ] Figma 링크 입력 → Figma REST API(`GET /v1/images/{fileKey}?ids=...`)로 프레임 PNG export
- [ ] Personal Access Token 또는 OAuth 필요 → 저장 방식 결정
- [ ] 링크의 `node-id` 있으면 해당 프레임만, 없으면 최상위 프레임 목록에서 선택
- [ ] 원본 링크 저장 → "Figma에서 열기" 버튼
- [ ] (추후) 재동기화: 디자인 변경 시 이미지 갱신 — 핀 위치 틀어짐 문제는 C-10(페이지 교체 불가)과 충돌

## 작업 메모
- POI 렌더링은 서버 OS 글꼴 사용 → 없는 글꼴은 대체 글꼴(레이아웃 차이 가능). 원본과 똑같아야 하면 PowerPoint에서 PDF로 내보내 업로드 권장
- 슬라이드 수 상한은 PDF 페이지 상한(200)과 공유
