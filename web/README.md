# web — Step 1: 코어 서버 + 기획자용 웹 뷰어

기획서 이미지/PDF를 올려 캐러셀로 보고, 영역을 드래그해 포스트잇(`SPEC-xxx`)을 발급하는 웹 서비스.
Step 2~4(IDE 플러그인, GitLab 스캐너)가 모두 이 서버의 API를 사용한다.

- 계획: [`tasks/step1/00-overview.md`](../tasks/step1/00-overview.md)
- Task: [`tasks/README.md`](../tasks/README.md) 의 T1-xx
- 기술 스택 (C-07, C-14, C-15)

| 폴더 | 영역 | 스택 |
|---|---|---|
| [`server/`](server/) | BE | Spring Boot 4.1 · Java 21 · Gradle · MariaDB · Flyway |
| [`client/`](client/) | FE | Vite · React 19 · TypeScript · React Router (FSD) |

## 핵심 기능 (MVP)
1. 다중 이미지 / PDF / 클립보드 붙여넣기 → 캐러셀 뷰어
2. 박스 드래그 → `name`, `description` 입력 → `SPEC-n` 발급
3. [ID 복사] / [주석 템플릿 복사]
4. `/view/SPEC-n` → 해당 페이지 이동 + 박스 하이라이트

## 로컬 실행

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
