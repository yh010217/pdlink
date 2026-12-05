# T3-06 매핑 파일 스캔 & 연결 저장 (BE)

- 우선순위: P0
- 의존: T3-03, C-30~C-32, [`../spec-link-file-format.md`](../spec-link-file-format.md)
- 상태: ⚪
- **작업 위치: git worktree `../pdlink-web-links` (브랜치 `feature/spec-link-web`), 별도 채팅** (C-31). 공통 문서는 J-L-10 규칙대로

## 할 일
- [ ] 언어별 선언 찾기 (Java 구현, 도메인 순수 클래스): 형식 문서 "위치 찾기 규칙" + 예시표 테스트 전부
- [ ] 스캔에 매핑 추가
  - 전체 스캔: `.devpbara/` 트리 조회 → 매핑 파일 읽기 → 가리키는 파일 읽기 → 해석
  - 증분 스캔: 매핑 파일이 바뀌었거나, 매핑이 가리키는 파일이 바뀌었으면(이름 변경·삭제 포함) 해당 연결 다시 해석
- [ ] `spec_links` 확장 (착수 시 다음 Flyway 버전 배정, V4는 페이지 검색에서 사용): `source`(`COMMENT`|`MAPPING`), `symbol`, `mapping_file`, `note`, `status`(형식 문서 결과 상태), 끊어진 연결은 `line_number` NULL 허용
  - 저장 단위: 주석은 지금처럼 파일 단위 교체, 매핑은 매핑 파일 단위 교체
- [ ] `GET /api/specs/{specId}/links` 응답에 `source`, `symbol`, `note`, `status`, `mappingFile` 추가 (기존 필드 유지). 끊어진 연결은 GitLab 링크를 매핑 파일 위치로
- [ ] `step3/00-overview.md` 흐름·데이터·API 갱신

## 완료 기준
- 매핑 파일 Push → `spec_links`에 MAPPING 연결 저장(끊어진 연결 포함), 빌드 성공

## 작업 메모
