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
    participant W as 웹 화면
    participant D as DocumentUploadService
    participant R as 문서 조회 API
    participant B as DocumentUploadWorker
    participant C as PageImageConverter
    participant F as FileStorage
    participant DB as MariaDB

    U->>W: 이미지 / PDF / PPTX 선택
    W->>D: POST /api/documents/uploads (title, files)
    D->>C: 파일 헤더 검증
    D->>F: 원본 저장
    D->>DB: DOC 번호로 문서와 처리 대기 상태 저장
    D-->>W: 202 (docId, PENDING)
    par 백그라운드 변환
        B->>DB: 작업 점유 (PROCESSING)
        B->>F: 원본 읽기
        B->>C: 페이지 이미지 변환·텍스트 추출
        B->>F: 페이지 이미지 저장
        alt 성공
            B->>DB: 페이지·검색 텍스트와 READY를 함께 커밋
        else 실패
            B->>DB: FAILED와 이유 저장
        end
        B->>F: 원본 정리
    and 웹에서 상태 확인
        loop 처리 중일 때만
            W->>R: 문서 상세 또는 목록 조회
            R->>DB: 현재 문서와 처리 상태 조회
            R-->>W: 처리 상태, 준비 완료 시 페이지
        end
    end
```

변환과 파일 저장 전체를 DB 트랜잭션으로 묶지 않는다. 기존 동기 생성(`POST /api/documents`)과 페이지 추가는 응답 전에 변환·저장을 마친다.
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
