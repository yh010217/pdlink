# 웹 주요 시퀀스

[목차](README.md) · **현재 구현**. API 인증 필터와 Controller/Mapper는 필요한 경우에만 따로 표시한다.

## 1. 로그인과 인증된 요청

```mermaid
sequenceDiagram
    actor U as 사용자
    participant W as 웹 화면
    participant A as AuthService
    participant DB as MariaDB
    participant T as TokenIssuer
    participant API as 인증이 필요한 API

    U->>W: 아이디와 비밀번호 입력
    W->>A: POST /api/auth/login
    A->>DB: login_id로 사용자 조회
    DB-->>A: 비밀번호 해시와 회원 상태
    A->>A: 비밀번호 및 승인 정책 검사
    alt 로그인 가능
        A->>T: access token 발급
        T-->>A: 토큰과 유효 기간
        A-->>W: 로그인 응답
        W->>W: localStorage에 토큰과 만료 시각 저장
        W->>API: Authorization Bearer 토큰으로 요청
        API->>API: Spring Security가 JWT 검증
        API-->>W: 요청 결과
    else 자격 증명 오류 또는 승인 필요
        A-->>W: 401 또는 403 오류
    end
```

현재 refresh token은 없다. 승인 강제는 기본 비활성이라 PENDING 회원도 로그인할 수 있다.
IDE도 같은 로그인 API를 사용하지만 VS Code는 SecretStorage, IntelliJ는 PasswordSafe에 토큰을 보관한다.

## 2. 문서 업로드와 페이지 이미지 저장

```mermaid
sequenceDiagram
    actor U as 기획자
    participant W as 웹 업로드 화면
    participant D as DocumentService
    participant C as PageImageConverter
    participant F as FileStorage
    participant DB as MariaDB
    participant M as 응답 Mapper / URL 서명기

    U->>W: 이미지 / PDF / PPTX 선택
    W->>D: POST /api/documents (title, files)
    D->>C: 파일 내용을 판별하고 페이지 이미지로 변환
    C-->>D: 이미지 바이트와 크기 목록
    D->>DB: document_seq로 DOC 번호 발급
    loop 각 페이지
        D->>F: UUID 기반 image_key로 이미지 저장
        D->>D: 문서에 페이지 번호와 image_key 추가
    end
    D->>DB: documents와 pages 저장 (저장소 트랜잭션)
    alt DB 저장 성공
        DB-->>D: 저장된 문서
        D-->>M: 문서와 페이지 정보
        M->>M: 만료되는 서명 이미지 URL 생성
        M-->>W: 201 문서 상세 응답
    else 파일 또는 DB 저장 중 실패
        D->>F: 이번 요청에서 저장한 파일 정리
        D-->>W: 오류 응답
    end
```

변환과 파일 저장 전체를 DB 트랜잭션으로 묶지 않는다. 기존 문서에 페이지를 추가할 때도 같은 저장 흐름을 쓴다.
DB에는 이미지 URL 대신 저장소 key를 보관한다.

## 3. 박스 드래그에서 SPEC 발급까지

```mermaid
sequenceDiagram
    actor U as 기획자
    participant W as 페이지 뷰어
    participant S as SpecService
    participant DB as MariaDB

    U->>W: 핀 추가 모드에서 박스 드래그
    W->>W: 이미지 기준 0~1 좌표 계산
    U->>W: 핀 이름 / 설명 입력 후 저장
    W->>S: POST /api/documents/DOC-n/specs
    S->>DB: 활성 문서와 해당 페이지 확인
    S->>DB: spec_seq로 전역 번호 발급
    S->>S: 이름과 좌표 검증, Spec 생성
    S->>DB: specs 저장 (트랜잭션)
    DB-->>S: 저장 완료
    S-->>W: SPEC-n, 좌표, 문서 정보
    W-->>U: 생성된 핀과 복사 액션 표시
    U->>W: 주석 복사 기호 선택
    W-->>U: // 또는 # 형태의 @spec 주석
    Note over W,DB: 클립보드 복사만으로 코드 연결이 DB에 등록되지는 않음
```

## 4. 코드 속 링크에서 원본 기획서 열기

```mermaid
sequenceDiagram
    actor U as 개발자
    participant W as 웹 라우터 / 뷰어
    participant S as 문서 / 핀 API
    participant DB as MariaDB
    participant F as 파일 API / FileStorage

    U->>W: /view/SPEC-n 접속
    opt 로그인되지 않음
        W-->>U: 로그인 화면
        U->>W: 로그인 후 원래 주소로 복귀
    end
    W->>S: GET /api/specs/SPEC-n
    S->>DB: 핀과 문서 조회 (삭제된 정보도 포함)
    DB-->>S: 핀 / 페이지 / 문서
    S-->>W: 위치, 문서, 서명 이미지 URL, deleted
    alt 활성 핀과 문서
        W->>W: /docs/DOC-n?page=P&highlight=SPEC-n으로 이동
        W->>S: 문서 상세와 핀 목록 조회
        S-->>W: 페이지 목록과 핀 목록
        W->>F: GET 서명 이미지 URL (exp, sig)
        F->>F: 서명과 만료 시각 검증
        F-->>W: 페이지 이미지
        W-->>U: 해당 페이지로 스크롤하고 박스 하이라이트
    else 삭제된 핀 또는 문서
        W-->>U: 삭제된 스펙 정보 표시
    end
```

주소 이동은 서버 302가 아니라 React 라우터가 처리한다. 이미지 요청은 JWT 대신 URL 서명을 검증한다.

## 코드 근거

- [AuthService](../../web/server/src/main/java/com/devpbara/auth/service/AuthService.java)
- [DocumentService](../../web/server/src/main/java/com/devpbara/document/service/DocumentService.java)
- [SpecService](../../web/server/src/main/java/com/devpbara/spec/service/SpecService.java)
- [SpecRedirectPage](../../web/client/src/pages/spec-redirect/SpecRedirectPage.tsx)
- [FileController](../../web/server/src/main/java/com/devpbara/file/controller/FileController.java)
