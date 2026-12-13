# IntelliJ 플러그인 연동 문제 원인 및 수정 방안

> 상태: 원인 분석 완료 (코드 미수정 · 구현 전 검토용)

---

## 1. 문제 1 — `DevpbaraApi`의 기본 HTTP/2 (`h2c`) 요청으로 인한 로그인/API 타임아웃 (필수 수정)

### 현상
- IntelliJ 플러그인 서버 주소를 Vite 개발 서버(`http://localhost:5173`)로 설정하면 오른쪽 JCEF 패널 화면은 열리지만, 로그인(`Tools → DEV-P-BARA → 로그인…`) 및 스펙 조회 API 호출이 실패합니다.

### 원인
- 대상 파일: `intellij-plugin/src/main/java/com/devpbara/intellij/api/DevpbaraApi.java` (25~28행)
- Java `HttpClient.newBuilder()`에 `.version(...)`을 지정하지 않으면 기본값 **`HttpClient.Version.HTTP_2`**가 적용됩니다.
- 평문 `http://` 요청에도 `Connection: Upgrade, HTTP2-Settings` (`h2c`) 헤더를 함께 보내는데, Vite `/api` 프록시(및 일부 사내 HTTP/1.1 리버스 프록시)가 `h2c` POST 요청을 정상 전달하지 못해 응답 없이 대기하다 `HttpTimeoutException`이 발생하고, 프록시 소켓이 `ECONNRESET`으로 종료됩니다.

#### 로컬 재현 테스트 결과
| HTTP 버전 | 요청 URL | 결과 |
|---|---|---|
| `HTTP_1_1` | `http://[::1]:5173/api/auth/login` | **200 OK** |
| `HTTP_2` (현재 기본값) | `http://[::1]:5173/api/auth/login` | **`HttpTimeoutException`** (+ Vite `ECONNRESET`) |
| `HTTP_1_1` / `HTTP_2` | `http://127.0.0.1:5173/api/auth/login` | `ConnectException` (문제 2 원인) |
| `HTTP_1_1` / `HTTP_2` | `http://localhost:5173/api/auth/login` | `ConnectException` (문제 2 원인) |

### 수정 방안
`DevpbaraApi.java`의 `CLIENT` 생성 시 **HTTP/1.1을 명시**합니다.

```java
private static final HttpClient CLIENT = HttpClient.newBuilder()
        .version(HttpClient.Version.HTTP_1_1)
        .connectTimeout(TIMEOUT)
        .followRedirects(HttpClient.Redirect.NORMAL)
        .build();
```

- 단건 JSON API 요청만 수행하므로 HTTP/1.1 사용에 따른 성능 불이익이 없으며, Vite 프록시 및 사내 평문 HTTP/리버스 프록시 환경과의 호환성 문제를 근본적으로 차단합니다.

---

## 2. 문제 2 — Vite 개발 서버의 IPv6 단독 바인딩 (`[::1]:5173`) (개발 환경 수정)

### 현상
- `http://localhost:5173` 접속 시 브라우저·JCEF는 정상 열리지만, IntelliJ JVM의 `HttpClient`는 `ConnectException`으로 연결 자체에 실패합니다.

### 원인
- 대상 파일: `web/client/vite.config.ts` (12~18행)
- Windows + Node.js 환경에서 `server.host`를 지정하지 않으면 Vite가 **`[::1]:5173` (IPv6 loopback)** 에만 바인딩됩니다.
- 브라우저/JCEF는 IPv6·IPv4를 함께 시도해 연결되지만, IntelliJ JVM(IPv4 우선)은 `localhost`를 `127.0.0.1:5173`으로 연결해 거절됩니다.

### 수정 방안
`web/client/vite.config.ts`의 `server` 블록에 IPv4 바인딩을 명시합니다.

```ts
server: {
  host: '127.0.0.1', // 또는 true (IPv4 + IPv6 모두 리슨)
  port: 5173,
  proxy: {
    '/api': 'http://127.0.0.1:8085',
  },
},
```

- `host: '127.0.0.1'`(또는 `true`)로 설정하면 브라우저와 IntelliJ JVM 모두 `http://localhost:5173`으로 일관되게 접속할 수 있습니다.

---

## 3. 문제 3 — 에디터 `Highlight: None` (`OFF`) 상태에서 로그인 후 Code Vision 미갱신 (선택적 UX 방어)

### 현상
- 파일의 Highlighting Level을 `None`(`OFF`)으로 둔 상태에서 로그인하면, 로그인 완료 알림이 뜬 뒤에도 에디터의 `SPEC-n — 로그인 필요` 표시가 갱신되지 않고 클릭 시 다시 로그인 창이 열립니다.

### 원인
- 대상 파일: `intellij-plugin/src/main/java/com/devpbara/intellij/vision/SpecCodeVisionProvider.java` (33행, 89~90행)
- `DaemonBoundCodeVisionProvider`는 파일의 하이라이팅이 꺼져 있으면 `DaemonCodeAnalyzer.restart()`를 수행하지 않아, 로그인 이전에 생성된 클릭 핸들러(`LoginFlow::login`)가 그대로 남습니다.

### 수정 방안 (선택)
- `Unauthorized` 엔트리의 클릭 핸들러에서 바로 `LoginFlow.login(project)`을 호출하지 않고, 먼저 `AuthStore.getInstance().isLoggedInCached()`를 확인합니다.
- 이미 로그인된 상태라면 로그인 창을 다시 띄우는 대신 `SpecPanelService.getInstance(project).open(specId)`를 실행하고 `Devpbara.refreshAll(false)`를 호출하도록 방어합니다.

---

## 4. 수정 후 확인해야 할 검증 체크리스트

위 1·2번 수정 및 `intellij-plugin` 재빌드 후 아래 순서로 검증합니다.

1. `http://localhost:5173` 기준 **Tools → DEV-P-BARA → 로그인…** 성공 여부
2. 에디터 Code Vision(`SPEC-1`, `SPEC-2`) 자동 갱신 여부
3. Code Vision 클릭 시 오른쪽 JCEF 패널에서 **`HostPageRequestHandler`가 `/__devpbara_ide_host`를 정상 가로채고, `setToken` 메시지가 iframe으로 전달되어 별도 로그인 화면 없이 기획서 2페이지 강조 영역이 바로 뜨는지** 여부
   - 만약 패널에 React 로그인 화면이나 404가 뜬다면 `HostPageRequestHandler`의 JCEF 요청 가로채기(`CefRequestHandler` 등록 타이밍/URL 매칭)를 추가 점검해야 합니다.
