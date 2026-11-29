# intellij-plugin — Step 4: JetBrains IDE 플러그인

코드의 `@spec` 주석을 DEV-P-BARA 기획서와 연결한다. Step 2(VS Code)와 같은 기능을 **모든 JetBrains IDE**(IntelliJ IDEA, WebStorm, PyCharm 등)에서 제공한다.

- 계획: [`tasks/step4/00-overview.md`](../tasks/step4/00-overview.md) · 결정 C-26~C-29 · 판단 [`tasks/JUDGMENTS.md`](../tasks/JUDGMENTS.md) Step 4
- 주석 형식·인식 규칙: [`tasks/spec-comment-format.md`](../tasks/spec-comment-format.md) (Step 1~4 공통)
- 지원: JetBrains IDE **2025.2 이상** (since-build 252, 상한 없음) · 배포: **zip 수동 설치**
- 상태: MVP 구현, 2025.3.3 기준 빌드·파서 테스트 통과. **2025.2 기준 빌드와 실제 IDE 동작은 아직 확인 안 함** → 아래 "배포 전 확인"

## 기능

| 기능 | 위치 | VS Code 대응 |
|---|---|---|
| 주석 줄 위 `SPEC-104 · 이름` 표시, 클릭 → 기획서 패널 | Code Vision (편집기) | CodeLens |
| 이름·설명·문서/페이지·페이지 이미지, [패널에서 보기] [웹에서 열기] | 마우스 호버 / Ctrl+Q | 호버 |
| 기획서 페이지 + 영역 하이라이트 (embed 화면) | 오른쪽 Tool Window "DEV-P-BARA" | 스펙 패널 |
| 로그인 / 로그아웃 / 스펙 ID로 열기 / 새로고침 | Tools › DEV-P-BARA | 명령 팔레트 |
| 서버 주소, 표시 켜기·끄기 | Settings › Tools › DEV-P-BARA | 설정 |

표시 상태: `불러오는 중…` / `로그인 필요`(클릭 → 로그인, 이미 로그인했다면 기획서 패널) / `없는 스펙` / `(삭제됨)` / `조회 실패`(클릭 → 다시 시도)

## 설치 (팀원)

1. `devpbara-intellij-<버전>.zip` 받기 (압축 풀지 않음)
2. Settings › Plugins › ⚙ › **Install Plugin from Disk…** → zip 선택 → IDE 재시작
3. Settings › Tools › **DEV-P-BARA** → 서버 주소 입력
   - 배포 서버: `http://<서버 PC IP>:8085` · 개발 서버: `http://localhost:5173`
4. Tools › DEV-P-BARA › **로그인…** (웹과 같은 계정)
5. 코드에 `// @spec: http://…/view/SPEC-104 (이름)` 주석이 있는 파일을 열면 주석 위에 스펙 이름이 보인다

- 토큰은 IDE 비밀번호 저장소(PasswordSafe, Windows 자격 증명 관리자 등)에 저장. 서버 주소를 바꾸면 다시 로그인
- Code Vision이 안 보이면 Settings › Editor › Inlay Hints › Code vision이 켜져 있는지 확인

## 빌드 (개발자)

### 매핑 파일로 연결하기 (코드 주석과 병행)

- 편집기 우클릭 또는 Tools › DEV-P-BARA › **이 위치를 SPEC에 연결…** → 선언(또는 파일 전체), SPEC ID, 메모, 저장할 파일을 고릅니다. 서버에서 가져온 스펙 이름 확인 후 저장합니다.
- 프로젝트 루트 `.devpbara/java.json`, `js.json`, `ts.json`, `python.json` 중 필요한 언어 파일만 둡니다. `java.payment.json`처럼 나누어도 됩니다.
- 선언 위 Code Vision 클릭 → 연결된 SPEC 목록 → 패널에서 보기 / 연결 삭제.
- 오른쪽 DEV-P-BARA Tool Window의 **연결** 탭: SPEC별 위치 목록. 더블클릭 → 코드로 이동, **기획서 보기** → 연결된 기획서, **연결 삭제** → 선택 항목 삭제.
- 심볼·파일이 없어지면 트리에 ⚠, 매핑 파일에 경고. 깨진 연결 더블클릭 → 매핑 파일을 열어 수정합니다.
- 매핑 JSON은 Git에 커밋해 공유합니다. 편집 중인 내용도 반영하며 시그니처 변경 자동 수정은 하지 않습니다.
- Java는 `OrderService#cancel`처럼 오버로드가 없으면 파라미터를 생략합니다. Python 예: `OrderService.create`. 형식은 [`tasks/spec-link-file-format.md`](../tasks/spec-link-file-format.md).

### 개발 명령

필요: JDK 21 (없으면 JetBrains IDE에 들어 있는 JBR 지정, 아래 예시). Gradle은 wrapper가 받는다.

```powershell
cd intellij-plugin

# 기본: 최소 지원 버전 IntelliJ IDEA Community 2025.2 기준 (처음 한 번 약 1GB 다운로드)
./gradlew.bat buildPlugin

# 빠르게: PC에 설치된 IDE 기준 (다운로드 없음) + JDK 21 대신 IDE의 JBR 사용
./gradlew.bat buildPlugin "-PplatformLocalPath=C:/Program Files/JetBrains/IntelliJ IDEA 2025.3.3" "-Porg.gradle.java.installations.paths=C:/Program Files/JetBrains/IntelliJ IDEA 2025.3.3/jbr"

./gradlew.bat test      # 주석 인식 테스트 (공통 예시표). 위와 같은 -P 옵션 사용 가능
./gradlew.bat runIde    # 플러그인이 설치된 개발용 IDE 실행 (sandbox)
```

결과: `build/distributions/devpbara-intellij-<버전>.zip` (플러그인 jar + gson)

## 배포 전 확인

2026-10-15 MVP 구현 시점에는 **다운로드 시간 문제로 아래 1번을 건너뛰었다** (사용자 결정). 팀에 zip을 배포하기 전에 한 번 진행한다. 추적: [`tasks/step4/T4-06-release-check.md`](../tasks/step4/T4-06-release-check.md)

### 1. 최소 지원 버전(2025.2) 기준 빌드

지금까지는 PC에 설치된 **IntelliJ IDEA 2025.3.3** 기준으로만 컴파일했다. 2025.3에서 새로 생긴 API를 썼다면 2025.3에서는 빌드되지만 **2025.2 IDE에서 플러그인이 실패**할 수 있다.

```powershell
cd intellij-plugin
./gradlew.bat clean buildPlugin "-Porg.gradle.java.installations.paths=C:/Program Files/JetBrains/IntelliJ IDEA 2025.3.3/jbr"
```

- `-PplatformLocalPath` 없이 실행 → `gradle.properties`의 `platformVersion=2025.2`를 내려받아 컴파일 (처음 한 번 약 1GB, 수 분~십여 분)
- 컴파일 오류가 나면 해당 API를 2025.2에 있는 것으로 바꾼다. 특히 주의할 곳:
  - `panel/HostPageRequestHandler` — JCEF(`org.cef.*`) 요청 가로채기 API
  - `vision/SpecCodeVisionProvider` — Code Vision(`ClickableTextCodeVisionEntry` 생성자)
  - `docs/*` — 문서 API(`DocumentationTargetProvider`, `DocumentationResult.images`)
- 선택: `./gradlew.bat verifyPlugin` — 여러 IDE 버전 호환성 검사 (IDE를 추가로 내려받음)

### 2. 실제 IDE 동작 확인 (서버 필요)

서버 실행(`web/README.md`) 후 zip을 설치해 확인한다.

- [ ] 개발 서버(`http://localhost:5173`)로 로그인 → 주석 위 `SPEC-n · 이름` 표시 (처음엔 `불러오는 중…` → 잠시 후 이름)
- [ ] 표시 클릭 → JCEF가 `/__devpbara_ide_host`를 가로채고 iframe에 `setToken`을 전달해, 오른쪽 Tool Window에 해당 페이지 + 박스 하이라이트가 별도 로그인 없이 표시됨
- [ ] `Highlight: None`에서 이전 `로그인 필요` 표시가 남아 있으면, 로그인 후 클릭했을 때 로그인 창 없이 기획서 패널이 열림
- [ ] 다른 스펙 클릭 → 같은 Tool Window에서 이동, 탭 제목 = 스펙 ID
- [ ] 마우스 호버 / Ctrl+Q → 이름·설명·문서·페이지 이미지, [패널에서 보기] [웹에서 열기] 링크 동작
- [ ] IDE 테마(밝음/어두움) 전환 → 패널 테마 따라감
- [ ] 로그아웃 → 표시가 `로그인 필요`로 바뀜, 클릭 → 로그인 창
- [ ] Settings에서 서버 주소 변경 → 패널 초기화, 다시 로그인 필요
- [ ] 배포 서버(8085, 단일 jar)에서도 패널이 뜨는지 (서버 CSP `frame-ancestors 'self'` 통과, J-4-05-01)
- [ ] IntelliJ IDEA 외 IDE 하나(예: WebStorm)에서도 설치·표시

구현했지만 실제 동작을 아직 보지 못한 부분(문제 시 우선 확인): 호버 문서가 주석 위 마우스 호버로 뜨는지(안 뜨면 Ctrl+Q로는 뜨는지), 호버의 [패널에서 보기] 링크, JCEF 호스트 페이지 가로채기.

## 구조

```
src/main/java/com/devpbara/intellij/
├── Devpbara.java              공통: 새로고침(캐시 비우기 + 편집기 재계산), 상수
├── DevpbaraListener.java      로그인·로그아웃·설정 변경 알림 (메시지 버스)
├── DevpbaraIcons.java
├── parser/                    주석 인식 (순수 Java, 공통 정규식) — T4-02
├── settings/                  설정 저장(devpbara.xml), Settings 화면 — T4-03
├── auth/                      토큰 보관(PasswordSafe), 로그인 창·흐름 — T4-03
├── api/                       서버 API(java.net.http + gson), 조회 캐시 — T4-03
├── actions/                   Tools › DEV-P-BARA 메뉴 — T4-03
├── vision/                    Code Vision — T4-04
├── docs/                      호버/Ctrl+Q 문서, 페이지 이미지, 링크 처리 — T4-04
└── panel/                     Tool Window + JCEF embed 브라우저 — T4-05
src/main/resources/META-INF/plugin.xml   확장 지점·메뉴 등록
src/test/java/…/parser/                 공통 예시표 테스트
```

### 기획서 패널 동작 (T4-05)

```
JCEF 브라우저 → {서버}/__devpbara_ide_host   ← 플러그인이 가로채 직접 HTML 응답 (서버로 요청 안 감)
                └ iframe {서버}/embed/view/SPEC-n?theme=light|dark
메시지: 플러그인 → 호스트 페이지 → iframe  {source:'devpbara-host', type: goto|setToken|setTheme}
        iframe → 호스트 페이지 → 플러그인  {source:'devpbara', type: ready|loginRequired|specChanged}
```

호스트 페이지가 서버와 같은 주소(출처)에서 열린 것으로 취급되어 서버 CSP `frame-ancestors 'self'`를 **web 수정 없이** 통과한다. 메시지 규약은 `web/client/src/shared/lib/embedBridge.ts` (VS Code 패널과 같음). JCEF를 못 쓰는 환경이면 웹 브라우저로 연다.

## 주석 포맷을 바꿀 때

`tasks/spec-comment-format.md`를 먼저 고치고 `parser/SpecCommentParser`의 정규식과 테스트 예시표를 함께 바꾼다 (Step 1~3도 동시에).
