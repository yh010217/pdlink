# Docker MariaDB로 다른 PC에서 테스트하기

Windows PowerShell 기준입니다. DB는 Docker에서, 서버와 화면은 PC에서 실행합니다. 별도 안내가 없으면 저장소 루트(`pdlink`)에서 명령을 실행합니다.

## 1. 준비

- 저장소와 함께 `web/compose.yml`, `web/scripts/run-local.ps1`, `web/.env.local.example`을 가져옵니다.
- Docker Desktop을 실행합니다 (Linux containers 모드).
- 서버 실행에는 JDK 21, 화면 실행에는 프로젝트 Vite 버전이 지원하는 Node.js와 npm이 필요합니다.
- 3306(DB), 8085(서버), 5173(화면) 포트를 비워 둡니다.

```powershell
docker version
docker compose version
java -version
node --version
npm --version
```

Docker만 있으면 3단계까지 DB 준비를 마칠 수 있습니다. Gradle은 저장소 Wrapper가 받으므로 별도 설치하지 않습니다. 첫 실행에는 이미지·Gradle·의존성 다운로드를 위한 인터넷 연결이 필요합니다.

## 2. PC별 설정 파일 만들기 (최초 1회)

```powershell
Copy-Item web/.env.local.example web/.env.local
notepad web/.env.local
```

`DB_PASSWORD`와 `MARIADB_ROOT_PASSWORD`를 서로 다른 비밀번호로 바꾸고 저장합니다. 예시 값을 그대로 사용하지 마세요. 파서 차이를 피하려면 충분히 긴 영문·숫자 조합을 따옴표 없이 입력합니다.

| 설정 | 용도 |
|---|---|
| DB_URL | 기본 jdbc:mariadb://localhost:3306/devpbara |
| DB_USERNAME | devpbara 유지 (Compose가 이 이름으로 계정 생성) |
| DB_PASSWORD | 서버가 사용하는 devpbara 계정 비밀번호 |
| MARIADB_ROOT_PASSWORD | DB 관리용 root 비밀번호 |

`.env.local`은 Git에서 제외됩니다. 다른 PC에서는 예시로 새로 만들면 됩니다. 이미 파일이 있는 PC에서는 복사 명령으로 덮어쓰지 마세요.

## 3. MariaDB 이미지 다운로드 및 DB·계정 생성

```powershell
docker compose --env-file web/.env.local -f web/compose.yml up -d --wait
docker compose --env-file web/.env.local -f web/compose.yml ps
```

`pdlink-mariadb`가 `healthy`이면 준비 완료입니다. 최초 실행 시 다음 항목이 자동 생성됩니다.

- MariaDB 10.11 컨테이너
- DB devpbara (utf8mb4 / utf8mb4_unicode_ci)
- 계정 devpbara 및 devpbara.* 전체 권한
- 데이터를 보관할 Docker named volume

테이블은 직접 만들지 않습니다. 서버가 처음 실행될 때 Flyway가 생성합니다. 접속 주소는 `127.0.0.1:3306`이며 이 PC에서만 접근할 수 있습니다. Windows 서버가 Docker 포트 전달로 연결할 수 있도록 DB 계정의 호스트는 `%`입니다.

**DB 준비만 필요하면 여기서 마칩니다.** 아래 단계는 앱을 실제 테스트할 때 진행합니다.

## 4. 개발 서버 실행 및 Flyway 적용

저장소 루트에서 새 PowerShell 터미널을 열고 실행합니다.

```powershell
powershell -ExecutionPolicy Bypass -File web/scripts/run-local.ps1
```

스크립트가 `web/.env.local`의 DB 설정을 읽어 local 프로필로 실행합니다. 기본 프로필인 nodb는 DB를 사용하지 않으므로 이 명령을 사용합니다.

첫 실행 시 `web/server/src/main/resources/db/migration/V1~V4__*.sql`이 순서대로 적용됩니다. 서버 시작과 시드 생성 로그를 확인합니다. API 기본 주소는 `http://localhost:8085`입니다. 문서가 없는 DB에는 샘플 문서 1개, 페이지 3개, 핀 3개가 만들어집니다.

## 5. DB와 API 확인

다른 터미널에서 접속합니다.

```powershell
docker exec -it pdlink-mariadb mariadb -u devpbara -p devpbara
```

암호 요청에 `.env.local`의 DB_PASSWORD 값을 입력한 뒤 SQL을 실행합니다.

```sql
SHOW TABLES;
SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank;
SELECT COUNT(*) FROM documents;
SELECT COUNT(*) FROM pages;
SELECT COUNT(*) FROM specs;
exit;
```

예상 결과:

- users, documents, pages, specs, gitlab_projects, spec_links, page_search, flyway_schema_history
- 시퀀스 document_seq, spec_seq
- Flyway 버전 1, 2, 3, 4의 success가 모두 1
- 새 local DB 기준 문서 1개, 페이지 3개, 핀 3개

```powershell
Invoke-RestMethod http://localhost:8085/api/health
```

## 6. 화면 테스트 (선택)

서버 터미널을 유지하고 저장소 루트에서 새 터미널을 엽니다.

```powershell
cd web/client
npm ci
npm run dev
```

브라우저에서 `http://localhost:5173`에 접속합니다. 회원가입 후 로그인하여 샘플 문서와 핀을 확인합니다. **첫 가입자가 관리자**입니다. 각 PC는 별도의 DB 볼륨을 사용하므로 계정과 테스트 데이터도 별도로 생성됩니다.

## 7. 중지와 재실행

서버와 화면은 각각 실행한 터미널에서 Ctrl+C로 종료합니다. DB는 저장소 루트에서 중지합니다.

```powershell
docker compose --env-file web/.env.local -f web/compose.yml stop
```

다음 테스트에서는 3단계의 up 명령 후 4단계와 필요하면 6단계를 실행합니다. 설정 파일이나 DB·계정을 다시 만들 필요가 없습니다. 컨테이너를 삭제해도 named volume을 유지하면 데이터가 남습니다. unless-stopped 정책이므로 명시적으로 중지하지 않은 DB 컨테이너는 Docker 재시작 시 자동 기동될 수 있습니다.

## 문제 해결

- **3306 충돌:** 다른 MySQL/MariaDB를 중지하거나 compose.yml의 포트를 `127.0.0.1:3307:3306`으로 바꾸고 DB_URL도 localhost:3307로 맞춥니다.
- **DB 시작 실패:** 아래 로그 명령으로 원인을 확인합니다.
- **Access denied:** 환경 파일과 기존 DB 계정의 비밀번호가 일치하는지 확인합니다. 환경변수는 빈 볼륨의 최초 초기화 때만 사용됩니다. 파일의 비밀번호만 바꿔도 기존 계정 비밀번호는 바뀌지 않습니다.
- **Java 21 없음:** JDK 21을 설치하고 JAVA_HOME과 PATH를 설정한 뒤 새 터미널에서 실행합니다.
- **Flyway 체크섬 오류:** 이미 적용한 V*.sql은 수정하지 않습니다. 스키마 변경은 새 V4__설명.sql 등으로 추가합니다.

```powershell
docker compose --env-file web/.env.local -f web/compose.yml logs --tail 100 mariadb
```

## 테스트 DB 완전 초기화 (필요할 때만)

서버를 먼저 종료합니다. **아래 명령은 이 Compose의 DB 볼륨과 모든 DB 데이터를 삭제합니다.** 업로드 파일은 별도 저장소이므로 삭제되지 않습니다.

```powershell
docker compose --env-file web/.env.local -f web/compose.yml down -v
docker compose --env-file web/.env.local -f web/compose.yml up -d --wait
```

이후 4단계로 서버를 실행하면 Flyway와 샘플 데이터가 다시 적용됩니다.

배포용 prod 실행은 [web 실행 안내](README.md)의 배포 절차를 따릅니다. web/.env의 DB 비밀번호를 이 DB와 일치시키고 JWT·파일 URL 시크릿도 설정해야 합니다. local과 prod에서 같은 DB를 쓰면 샘플 데이터도 공유되므로 깨끗한 배포 테스트에는 별도 DB를 사용하세요.
