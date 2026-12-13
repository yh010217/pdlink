# DEV-P-BARA Space 기능 캡처 모음 (새 시나리오 준비)

> Worktree: `c:\Users\cyh01\Desktop\pdlink-space-demo` (`docs/space-demo-guide`)  
> DB: `devpbara_space_demo` · 서버: `http://localhost:5173` (BE `8085` + FE `5173`)

---

## 업로드된 샘플 기획서 및 데이터

- **문서 1 (`DOC-1`)**: `DEV-P-BARA Space 작성 및 SPEC 참조 기획서` (2페이지 PDF)
  - `SPEC-1`: `명시적 SPEC 참조 문법`
  - `SPEC-2`: `Space Ctrl 미리보기 팝업`
- **문서 2 (`DOC-2`)**: `DEV-P-BARA 변경 연결 및 IDE 임베드 기획서` (2페이지 PDF)
  - `SPEC-3`: `IDE 읽기 전용 Space 패널`
- **생성된 Space**: `Space 읽기 화면 및 Ctrl 미리보기 구현` (`SPACE-8c643b32-0a72-4e98-aa32-178bfd90a8fd`)
  - **구현 대상**: `SPEC-2`
  - **참고 규칙**: `SPEC-1`, `SPEC-3`
- **계정**: 기획자 `planner01` (`김기획`) / 개발자 `dev01` (`이개발`) · 비밀번호 `demo1234!`

---

## 캡처 목록 (총 10컷)

| 번호 | 파일 | 담은 화면 |
|---|---|---|
| 01 | [01-documents-uploaded.png](images/01-documents-uploaded.png) | 새로 만든 우리 서비스 기획서 2종(`DOC-1`, `DOC-2`) 업로드 완료 화면 |
| 02 | [02-space-editor-ref-insert.png](images/02-space-editor-ref-insert.png) | 새 Space 편집 화면 (Markdown 본문, **참조 삽입**, 참고/구현 대상 SPEC 지정) |
| 03 | [03-space-detail-view.png](images/03-space-detail-view.png) | 저장된 Space 읽기 화면 (`[[spec:...]]` 링크 vs 일반 텍스트 `SPEC-1`, 역할 칩) |
| 04 | [04-space-ctrl-preview.png](images/04-space-ctrl-preview.png) | Space 읽기 화면에서 `SPEC-2` 링크 위 **`Ctrl` 미리보기** (핀 영역 크롭 이미지 포함) |
| 05 | [05-spec-backlink-impl.png](images/05-spec-backlink-impl.png) | `SPEC-2` 기획서 뷰어 우측 패널의 역방향 연결 (**이 SPEC이 구현 대상**) |
| 06 | [06-spec-backlink-ref.png](images/06-spec-backlink-ref.png) | `DOC-2` `SPEC-3` 기획서 뷰어 우측 패널의 역방향 연결 (**이 SPEC을 참고함**) |
| 07 | [07-space-list.png](images/07-space-list.png) | `Spaces` 목록 화면 |
| 08 | [08-embed-space-view.png](images/08-embed-space-view.png) | IDE 임베드 읽기 전용 Space 화면 (`← SPEC-2` · `웹에서 열기`) |
| 09 | [09-embed-space-ctrl-preview.png](images/09-embed-space-ctrl-preview.png) | IDE 임베드 Space 안에서의 **`Ctrl` 미리보기** (`SPEC-1` 크롭 이미지) |
| 10 | [10-embed-space-to-spec.png](images/10-embed-space-to-spec.png) | IDE 임베드 Space → `SPEC-1` 핀 이동 및 상단 **`← Space`** 왕복 복귀 버튼 |
