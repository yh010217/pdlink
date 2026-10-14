# T1-01 프로젝트 셋업

- 우선순위: P0
- 의존: D-01(기술 스택) 확정
- 상태: ⚪ 스택 확정 대기

## 할 일
- [x] 저장소 구조: 모노레포, Step 1은 `web/` (C-05)
- [ ] `web/` 내부 FE/BE 분리 방식 결정 (예: `web/server`, `web/client` 또는 단일 풀스택)
- [ ] BE 프로젝트 초기화, 헬스체크 엔드포인트
- [ ] FE 프로젝트 초기화, 라우팅 골격 (`/`, `/docs/:docId`, `/view/:specId`)
- [ ] DB 연결 + 마이그레이션 도구 세팅
- [ ] 파일 저장소 추상화 (로컬 디스크 → 추후 S3/MinIO 교체 가능하게)
- [ ] 환경변수: `PUBLIC_BASE_URL`(viewerUrl 생성용), DB, 스토리지 경로
- [ ] 로컬 실행 스크립트 / README
- [ ] lint, formatter 기본 설정
- [x] git init + .gitignore (origin: https://github.com/yh010217/pdlink.git)

## 완료 기준
- 로컬에서 FE/BE 동시 실행, FE에서 BE 헬스체크 호출 성공

## 작업 메모
