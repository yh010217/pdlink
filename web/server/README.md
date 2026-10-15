# devpbara-server (web BE)

Spring Boot 4.1 / Java 21 / Gradle. 패키지 구조·규칙은 [`.claude/rules/be-architecture.md`](../../.claude/rules/be-architecture.md).

## 실행

```powershell
./gradlew.bat bootRun        # http://localhost:8080/api/health
./gradlew.bat build          # 빌드 + 테스트
```

- 기본 프로필 `nodb`: DB(MariaDB) 없이 기동 (Flyway·JPA 메타데이터 접근 비활성). DB 준비 후 T1-02에서 전환.
- IntelliJ에서 열 때는 `web/server` 폴더를 Gradle 프로젝트로 연다.

## 환경변수

| 이름 | 기본값 | 설명 |
|---|---|---|
| `SERVER_PORT` | `8080` | |
| `PUBLIC_BASE_URL` | `http://localhost:5173` | viewerUrl 등 외부 노출 절대 URL 베이스 |
| `STORAGE_ROOT` | `./data/storage` | 업로드 파일 루트 (Linux 배포 시 절대경로 지정) |
| `DB_URL` | `jdbc:mariadb://localhost:3306/devpbara` | |
| `DB_USERNAME` / `DB_PASSWORD` | `devpbara` / (빈 값) | |

## 패키지

```
com.devpbara
├── common/config          AppProperties (devpbara.*)
├── common/health          GET /api/health
└── infrastructure/storage FileStorage(I/F) + LocalFileStorage
```
도메인 패키지(`document`, `spec`, `user` …)는 T1-02부터 추가.
