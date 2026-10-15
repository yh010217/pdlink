# T1-01 프로젝트 셋업

- 우선순위: P0
- 의존: C-07, C-08, C-13~C-19 확정 (블로커 없음)
- 상태: ⚪

## 할 일
- [x] 저장소 구조: 모노레포, Step 1은 `web/` (C-05)
- [x] `web/` 내부 FE/BE 분리 방식 결정 → `web/server`, `web/client` (C-13)
- [ ] BE 프로젝트 초기화 (Spring Boot 4.x, Java 21, Gradle — C-14), 구조는 `.claude/rules/be-architecture.md` (C-17), 헬스체크 엔드포인트
- [ ] FE 프로젝트 초기화 (Vite + React + TS — C-15), FSD 폴더 골격 (C-16), 라우팅 골격 (`/`, `/docs/:docId`, `/view/:specId`, `/login`)
- [ ] MariaDB 접속 설정 + 마이그레이션 도구 세팅 — **DB 미생성이라 연결 테스트는 안 함**. DB 없이도 서버가 기동되도록 구성
- [ ] 파일 저장소 추상화: 로컬 디스크 구현, 루트 경로는 설정값 (Windows 개발 → Linux 배포, C-08)
- [ ] 환경변수: `PUBLIC_BASE_URL`(viewerUrl 생성용), DB, 스토리지 루트 경로, JWT 시크릿/만료
- [ ] 로컬 실행 스크립트 / README
- [ ] lint, formatter 기본 설정
- [x] git init + .gitignore (origin: https://github.com/yh010217/pdlink.git)

## 완료 기준
- 로컬에서 FE/BE 동시 실행, FE에서 BE 헬스체크 호출 성공

## 작업 메모

### FE FSD 적용 규칙 (C-16, 가독성 우선)
- 레이어: `app` / `pages` / `widgets` / `features` / `entities` / `shared` (`processes`는 사용 안 함)
- import는 아래 레이어 방향으로만 (`pages → widgets → features → entities → shared`). 같은 레이어 slice끼리 직접 import 금지
- slice 외부 노출은 `index.ts`(public API)로만
- segment(`ui`/`model`/`api`/`lib`)는 **필요할 때만** 생성. 빈 폴더·파일 1개짜리 깊은 중첩 만들지 않음
- 애매하면 아래 레이어(entities/shared)에 두지 말고 사용하는 쪽에 먼저 두고, 재사용 생기면 내림

### Spring Boot 4.x 참고
- Boot 4는 auto-configuration이 모듈로 쪼개짐 → Flyway 등은 전용 starter(`spring-boot-starter-flyway`) 필요 여부 확인
- Jackson 3 기본 (패키지 `tools.jackson`) — JWT 라이브러리/직렬화 설정 시 주의
