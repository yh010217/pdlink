# T1-13 배포 & 팀 검증 (Zero-Plugin 테스트)

- 우선순위: P1
- 의존: T1-10 (MVP 기능 완료), C-24
- 상태: 🟡 배포 구성 완료 — 실제 배포·팀 검증은 사용자 (DB 생성 후)

## 할 일
- [x] 배포 환경 결정 → C-24: 당분간 사용자 Windows PC 로컬 실행, 추후 Linux 이전 가능하게
- [x] 단일 jar 배포 구성: FE 빌드를 BE jar에 포함(`-PwithClient`), 8085 하나로 화면+API, FE 라우트는 index.html로 (SpaWebConfig)
- [x] `prod` 프로필: 시크릿·DB·PUBLIC_BASE_URL·STORAGE_ROOT 환경변수 필수(기본값 없음), 시드 끔, 로그 파일
- [x] 스크립트: `web/scripts/build.ps1`(FE+BE 빌드), `web/scripts/run.ps1`(`web/.env` 읽어 실행), `run.sh`(Linux용)
- [x] 설정 예시 `web/.env.example` (시크릿 생성 명령 포함)
- [ ] (사용자) MariaDB DB 생성 → `web/.env` 작성 → build → run → 팀원 PC에서 `http://<PC IP>:8085` 접속
- [ ] (사용자) Windows 방화벽 8085 인바운드 허용 (팀원 접속 시)
- [ ] 파일 저장소 백업 (STORAGE_ROOT 폴더 + DB 덤프) — 운영 시작 시
- [ ] 팀 검증 시나리오
  1. 기획자: 실제 화면정의서 업로드 → 핀 10개 이상 생성
  2. 개발자: 주석 템플릿 복사 → 실제 코드에 부착 → Ctrl+클릭으로 확인
  3. 피드백 수집: 주석 포맷, 핀 생성 UX, 문서 개정 시 문제(C-10)
- [ ] 피드백을 Step 2 요구사항에 반영 (`step2-vscode-extension.md`)

## 완료 기준
- 팀원이 실제 업무에 1주 이상 사용, 피드백 정리 완료

## 작업 메모
- `PUBLIC_BASE_URL`은 팀원이 실제로 접속하는 주소와 같아야 함 (주석 링크·이미지 URL 기준). PC IP가 바뀌면 이미 코드에 붙인 주석 링크가 깨짐 → 고정 IP 또는 사내 DNS 이름 권장
- 시크릿을 바꾸면 기존 로그인 토큰·이미지 URL 무효 (재로그인으로 해결)
- 서비스 등록(재부팅 시 자동 실행)은 안 함 — 필요하면 NSSM/작업 스케줄러 (판단 J-13-05)
- 판단 근거: `tasks/JUDGMENTS.md` T1-13
- (사용자 추가) Docker MariaDB 테스트 환경: `web/compose.yml`(MariaDB 10.11, `127.0.0.1:3306`, named volume) + `web/.env.local`(git 제외, 예시 `web/.env.local.example`) + `web/scripts/run-local.ps1`(local 프로필 실행). 절차 `web/README.docker.md`
  - `.env.local`의 비밀번호는 **빈 볼륨 최초 초기화 때만** 적용 — 나중에 파일만 바꾸면 Access denied (볼륨 초기화 `down -v` 또는 DB에서 직접 변경)
  - DB 계정 호스트가 `%` (Docker 포트 전달 때문). 포트는 `127.0.0.1`에만 열려 외부 접속 불가
