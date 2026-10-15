# T3-02 데이터 모델 & 주석 파서 & 저장소

- 우선순위: P0
- 의존: T3-01
- 상태: ✅ (빌드 확인. 실제 GitLab 연동 확인은 사용자)

## 할 일
- [x] `V3__gitlab_links.sql`: `gitlab_projects`, `spec_links`
- [x] 도메인: `GitLabProject`(등록·스캔 상태), `SpecLink`, `SpecCommentParser`(공통 정규식, Java)
- [x] 파서 테스트: `tasks/spec-comment-format.md` 예시표
- [x] 저장소: 파일 단위 교체, 프로젝트 전체 교체, 스펙별 조회(프로젝트 정보 포함 조회 모델)

## 완료 기준
- 마이그레이션·저장소 빌드, 파서 예시표 통과

## 작업 메모
- `SpecCommentParserTest` 13개 통과 (공통 예시표 12 + 줄 번호/내용 1) — Step 2 확장과 같은 표
- `spec_links.spec_id`는 FK 없음 (없는 스펙 참조도 기록), `file_path` 인덱스는 앞 255자
