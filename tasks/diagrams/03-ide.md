# IDE 주요 시퀀스

[목차](README.md) · **현재 구현**. VS Code와 IntelliJ의 공통 흐름을 나타낸다.

## 1. 우클릭으로 심볼 매핑 추가

```mermaid
sequenceDiagram
    actor U as 개발자
    participant I as IDE 플러그인
    participant L as 로컬 코드 / 매핑 JSON
    participant S as 뎁피바라 API
    participant V as CodeLens / Code Vision / 연결 목록

    U->>I: 이 위치를 SPEC에 연결
    I->>L: 현재 소스에서 연결 가능한 선언 찾기
    L-->>I: 클래스 / 메서드 / 함수 / 필드 후보
    I-->>U: 선언 또는 파일 전체 선택
    U->>I: 연결 대상과 SPEC ID 입력
    I->>S: GET /api/specs/SPEC-n
    S-->>I: SPEC 이름과 삭제 여부
    I-->>U: 연결할 SPEC 확인 및 메모 입력
    U->>I: 연결 확정
    I->>L: .devpbara의 언어별 JSON에 file, symbol, spec 저장
    Note over I,L: 실행 취소 지원, 모르는 JSON 필드 보존
    I->>L: 매핑을 읽고 현재 선언 위치 해석
    L-->>I: 선언 위치 또는 끊어진 연결 상태
    I-->>V: 연결 표시 갱신
    Note over I,S: 여기까지 서버의 코드 연결 DB는 갱신하지 않음
```

GitLab로 커밋·Push한 후 서버가 매핑을 읽는 부분은 T3-06/07 범위이며, 현재 main에 통합되지 않았다.
심볼 매핑과 별개로 `@spec` 주석도 IDE에서 바로 인식한다.

## 2. 코드에서 기획서 패널 열기

```mermaid
sequenceDiagram
    actor U as 개발자
    participant I as IDE 플러그인 / 메타데이터 캐시
    participant S as 뎁피바라 API
    participant H as 패널 호스트 (Webview / JCEF)
    participant E as embed 웹 화면 (iframe)

    I->>I: 주석 또는 매핑에서 SPEC ID 확인
    opt 메타데이터 캐시 없음
        I->>S: GET /api/specs/SPEC-n (JWT)
        S-->>I: 이름, 설명, 문서, 위치
    end
    I-->>U: CodeLens / Code Vision 표시 (다중 연결은 외 N)
    opt @spec 주석 위에 마우스를 올림
        I-->>U: 해당 주석의 SPEC 호버 미리보기
    end
    U->>I: 기획서 패널에서 보기
    I->>H: 패널 생성 또는 기존 패널 재사용
    H->>E: /embed/view/SPEC-n 로드
    E-->>H: ready 메시지
    H-->>I: ready 중계
    I->>H: 저장된 access token 전달
    H->>E: setToken 메시지
    E->>S: SPEC / 문서 / 핀 조회 (JWT)
    S-->>E: 기획서 표시 데이터와 서명 이미지 URL
    E->>S: 서명 이미지 URL로 페이지 이미지 요청
    S-->>E: 이미지
    E-->>U: 읽기 전용 기획서와 핀 하이라이트
    opt 다른 SPEC 선택
        I->>H: goto 메시지
        H->>E: goto 중계, 웹 라우트 변경
    end
```

- VS Code는 Webview 안에 iframe을 두고 메시지를 중계한다.
- IntelliJ는 JCEF의 호스트 페이지 요청을 플러그인이 가로채 HTML을 제공하고, 그 안에 iframe을 둔다.
- 토큰이 없으면 기존 로그인 흐름을 거친다. 패널은 서버의 embed 화면을 재사용한다.
- 같은 선언에 여러 SPEC을 매핑할 수 있다. 선언 위 표시를 클릭하면 연결 목록에서 선택할 수 있다.
- **메서드명 호버로 매핑된 여러 SPEC을 모아 보여주는 기능은 아직 없다.** 현재 두 IDE의 호버 문서 제공자는 `@spec` 주석 위치만 처리한다.
- VS Code는 `@spec` 주석이 있는 파일을 저장할 때 [주석 파일 인덱스](05-comment-index-design.md)를 자동 갱신한다. IntelliJ의 자동 갱신은 [T4-09](../step4/T4-09-comment-index.md)에서 다룬다.

## 코드 근거

- [VS Code 연결 UI](../../vscode-extension/src/mapping/mappingUi.ts)
- [VS Code 패널](../../vscode-extension/src/specPanel.ts)
- [VS Code 주석 인덱스](../../vscode-extension/src/commentIndex.ts)
- [IntelliJ 매핑 서비스](../../intellij-plugin/src/main/java/com/devpbara/intellij/mapping/MappingService.java)
- [IntelliJ 패널 브라우저](../../intellij-plugin/src/main/java/com/devpbara/intellij/panel/SpecBrowser.java)
- [공통 embed 화면](../../web/client/src/pages/embed-viewer/EmbedViewerPage.tsx)
- [VS Code 매핑 CodeLens](../../vscode-extension/src/mapping/mappingLens.ts), [현재 주석 호버](../../vscode-extension/src/hover.ts)
- [IntelliJ 매핑 Code Vision](../../intellij-plugin/src/main/java/com/devpbara/intellij/vision/MappingCodeVisionProvider.java), [현재 주석 문서 제공자](../../intellij-plugin/src/main/java/com/devpbara/intellij/docs/SpecDocumentationTargetProvider.java)
