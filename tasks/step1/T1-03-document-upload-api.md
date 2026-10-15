# T1-03 문서 업로드 & 페이지 이미지화 API

- 우선순위: P0
- 의존: T1-02
- 상태: ⚪

## 할 일
- [ ] `POST /api/documents` — multipart: `title` + 이미지 N장 또는 PDF 1개
  - 이미지: 업로드 순서 = 페이지 순서
  - PDF: 페이지별 이미지로 변환 (D-05: 서버 변환 vs 브라우저 pdf.js 변환 후 이미지 업로드)
- [ ] 이미지 정규화: webp(또는 png) 변환, 최대 해상도 제한, `width/height` 추출
- [ ] (선택) 썸네일 생성 — 캐러셀 하단 썸네일 스트립용
- [ ] `POST /api/documents/{docId}/pages` — 페이지 추가 (클립보드 붙여넣기 이미지 대응, 위치 지정 옵션)
- [ ] `GET /api/documents` (목록: title, totalPages, 핀 개수, 대표 썸네일, updatedAt)
- [ ] `GET /api/documents/{docId}` (문서 + pages[])
- [ ] `PATCH /api/documents/{docId}` (title 변경)
- [ ] `DELETE /api/documents/{docId}` — 핀이 있으면 경고/soft delete
- [ ] 이미지 서빙: 정적 경로 또는 `GET /files/...`, 캐시 헤더
- [ ] 업로드 제한: 파일 크기, MIME 검증 (png/jpg/webp/gif/pdf)

## 고려 사항
- 페이지 순서 변경/삭제는 기존 핀 `pageNumber`에 영향 → MVP는 **추가만 허용** (C-10). 교체/재정렬/삭제는 MVP 이후
- 파일은 로컬 디스크 저장, 루트 경로는 설정값 (C-08). 경로 조합 시 OS 구분자 하드코딩 금지 (Windows 개발 → Linux 배포)
- PDF 변환 해상도(DPI)는 글자가 읽힐 수준으로 (예: 150~200dpi)

## 완료 기준
- 이미지 3장 / PDF 1개로 문서 생성 후 각 페이지 이미지 URL로 접근 가능

## 작업 메모
