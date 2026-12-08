# T1-03 문서 업로드 & 페이지 이미지화 API

- 우선순위: P0
- 의존: T1-02, C-20
- 상태: ✅ (빌드 확인. API 호출 확인은 사용자)

## 할 일
- [x] `POST /api/documents` — multipart: `title` + `files`(이미지 N장 / PDF, 섞어도 됨)
  - 이미지: 업로드 순서 = 페이지 순서
  - PDF: 서버에서 페이지별 PNG로 변환 (C-20, PDFBox, 150dpi)
- [x] 이미지 처리: 형식은 파일 내용으로 판별(png/jpg/gif/webp), `width/height` 추출, 화소 수 상한. **원본 그대로 저장**(재인코딩·리사이즈 안 함 — J-03-03)
- [ ] (선택) 썸네일 생성 — 안 함. 목록 썸네일은 1페이지 원본 이미지 URL (J-03-07)
- [x] `POST /api/documents/{docId}/pages` — 맨 뒤에 페이지 추가. 위치 지정 옵션은 C-10(추가만)과 충돌해 제외
- [x] `GET /api/documents` (목록: title, totalPages, specCount, thumbnailUrl, updatedAt)
- [x] `GET /api/documents/{docId}` (문서 + pages[])
- [x] `PATCH /api/documents/{docId}` (title 변경)
- [x] `DELETE /api/documents/{docId}` — soft delete (핀·파일 유지). 핀 있을 때 경고는 FE에서
- [x] 이미지 서빙: `GET /api/files/{key}?exp&sig` — 서명된 URL (C-22로 로그인 필수지만 `<img>`는 헤더를 못 보냄 → J-03-01)
- [x] 업로드 제한: 파일 50MB / 요청 200MB, PDF 200페이지, 이미지 4천만 화소

## 고려 사항
- 페이지 순서 변경/삭제는 기존 핀 `pageNumber`에 영향 → MVP는 **추가만 허용** (C-10). 교체/재정렬/삭제는 MVP 이후
- 파일은 로컬 디스크 저장, 루트 경로는 설정값 (C-08). 경로 조합 시 OS 구분자 하드코딩 금지 (Windows 개발 → Linux 배포)
- PDF 변환 해상도(DPI)는 글자가 읽힐 수준으로 (예: 150~200dpi)

## 완료 기준
- 이미지 3장 / PDF 1개로 문서 생성 후 각 페이지 이미지 URL로 접근 가능

## 작업 메모
- 이 파일의 생성 흐름은 동기 API 기준이다. 웹의 새 문서 화면은 [T1-31](T1-31-async-document-upload.md)의 비동기 접수를 사용한다.
- 업로드 흐름: 변환 → 파일 저장 → DB 저장. 변환이 오래 걸릴 수 있어 Service 메서드에 트랜잭션을 걸지 않음. DB 저장 실패 시 저장한 파일 삭제
- 이미지 key: `documents/DOC-n/{uuid}.{ext}` (동시 추가 시 덮어쓰기 방지)
- 업로드 파일은 메모리(byte[])로 처리 — 사내 사용 규모 기준. 대용량 필요 시 임시파일 스트리밍으로 변경
- 판단 근거: `tasks/JUDGMENTS.md` T1-03
