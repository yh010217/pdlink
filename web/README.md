# web — Step 1: 코어 서버 + 기획자용 웹 뷰어

기획서 이미지/PDF를 올려 세로 스크롤 뷰어로 보고, 영역을 드래그해 포스트잇(`SPEC-xxx`)을 발급하는 웹 서비스.
Step 2~4(IDE 플러그인, GitLab 스캐너)가 모두 이 서버의 API를 사용한다.

- 계획: [`tasks/step1/00-overview.md`](../tasks/step1/00-overview.md)
- Task: [`tasks/README.md`](../tasks/README.md) 의 T1-xx
- 기술 스택 (C-07, C-14, C-15)

| 폴더 | 영역 | 스택 |
|---|---|---|
| [`server/`](server/) | BE | Spring Boot 4.1 · Java 21 · Gradle · MariaDB · Flyway |
| [`client/`](client/) | FE | Vite · React 19 · TypeScript · React Router (FSD) |

## 핵심 기능 (MVP)
1. 다중 이미지 / PDF / 클립보드 붙여넣기 → 세로 스크롤 뷰어 (좌측 목차)
2. 박스 드래그 → `name`, `description` 입력 → `SPEC-n` 발급
3. [ID 복사] / [주석 템플릿 복사]
4. `/view/SPEC-n` → 해당 페이지 이동 + 박스 하이라이트
5. Space 별표 등록 → 사이드바 **자주 쓰는 Space**에서 바로 열기. 등록 목록은 계정에 저장됩니다.

## 개발 실행 (FE·BE 따로)

Docker가 설치된 다른 PC에서 테스트하려면 [Docker MariaDB 준비 및 테스트 순서](README.docker.md)를 참고합니다. DB·계정 생성부터 Flyway 확인, 화면 실행, 중지 방법까지 설명합니다.

```powershell
# 0. MariaDB에 DB·계정 생성 (server/README.md "DB 준비")

# 터미널 1 — BE (http://localhost:8085), 로컬 DB 사용
cd web/server
./gradlew.bat bootRun --args='--spring.profiles.active=local'

# 터미널 2 — FE (http://localhost:5173, /api는 BE로 프록시)
cd web/client
npm install
npm run dev
```

1. http://localhost:5173 → 로그인 화면에서 **회원가입** (첫 가입자는 관리자)
2. 로그인 → 샘플 문서(`local` 프로필 시드) 또는 "+ 새 문서"로 이미지/PDF 업로드
3. 뷰어에서 `P` → 영역 드래그 → 이름 입력 → `SPEC-n` 발급 → 주석 복사
4. 복사한 링크(`/view/SPEC-n`)로 접속 → 해당 페이지 + 박스 하이라이트

DB 없이(`nodb`, 기본 프로필) 띄우면 기동은 되지만 로그인 등 DB를 쓰는 기능은 실패한다. 환경변수는 각 폴더 README 참고.

## 배포 실행 (Windows PC, 단일 jar — T1-13)

화면과 API를 8085 포트 하나로 띄운다. 팀원은 `http://<이 PC IP>:8085` 로 접속.

```powershell
cd web
# 1회: 설정 파일 만들기 → 값 채우기 (DB, 시크릿 2개, 접속 주소, 파일 저장 위치)
copy .env.example .env
notepad .env

# 빌드 (FE 빌드 → BE jar에 포함): server/build/libs/devpbara-server.jar
powershell -ExecutionPolicy Bypass -File scripts/build.ps1

# 실행 (prod 프로필, .env 자동 적용)
powershell -ExecutionPolicy Bypass -File scripts/run.ps1
```

- 첫 실행 시 Flyway가 테이블을 만든다. 첫 가입자가 관리자
- 팀원 접속: Windows 방화벽에서 8085 인바운드 허용, `.env`의 `PUBLIC_BASE_URL`을 `http://<PC IP>:8085`로
- 업로드 파일은 `STORAGE_ROOT`(기본 예시 `C:/devpbara/storage`) — 백업 대상
- Linux로 옮길 때: 같은 jar + `web/.env` + `sh scripts/run.sh`
