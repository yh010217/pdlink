# 주요 구조와 시퀀스 다이어그램

2026-11-30 검토 기준. DB나 코드 전체를 읽기 전에 서비스의 데이터 흐름을 이해하기 위한 문서다.
GitHub 또는 Mermaid를 지원하는 Markdown 미리보기에서 다이어그램을 볼 수 있다.

## 읽는 순서

| 순서 | 문서 | 내용 | 기준 |
|---|---|---|---|
| 1 | [DB 관계와 데이터 소유권](01-data-model.md) | 문서·페이지·핀·코드 연결, JSON과 DB의 역할 | 현재 main의 V1~V3 |
| 2 | [웹 주요 시퀀스](02-web.md) | 로그인, 업로드, 핀 발급, 딥링크 | 현재 구현 |
| 3 | [IDE 주요 시퀀스](03-ide.md) | 우클릭 심볼 매핑, 기획서 패널 열기 | 현재 구현 |
| 4 | [현재 GitLab 스캔과 조회](04-gitlab-current.md) | Webhook, 전체/증분 스캔, 연결된 코드 조회 | 현재 구현 |
| 5 | [주석 인덱스와 정합성 복구](05-comment-index-design.md) | 자동 인덱싱, 최초 발견, 미등록 파일, 재시작·실패 복구 | **VS Code 구현 완료 / IntelliJ·서버 후속 설계** |
| 6 | [클라우독 SSO 후속 시퀀스](06-sso-design.md) | 외부 콜백 검증, 내부 계정 연결, 자체 JWT 로그인 | **계획안, 규격 확인 대기·미구현** |

현재 구현은 이 저장소의 `main` 기준이다. 별도 worktree의 T3-06/07 구현 상태는 포함하지 않는다.
후속 설계의 논리적 저장 항목은 최종 테이블·JSON 스키마를 뜻하지 않는다.

## 전체 연결 구조

```mermaid
flowchart LR
    Planner["기획자 / 웹 사용자"] --> Web["React 웹 뷰어"]
    Developer["개발자"] --> IDE["VS Code / IntelliJ"]
    Web -->|"JWT로 API 호출"| Server["Spring 서버"]
    IDE -->|"SPEC 메타데이터 조회"| Server
    IDE -->|"embed 웹 화면 재사용"| Web
    IDE -->|"심볼 매핑 작성"| Local["개발자 저장소의 .devpbara JSON"]
    Developer -->|"주석 작성 / 커밋 / Push"| GitLab["GitLab 저장소"]
    Local -->|"개발자가 커밋 / Push"| GitLab
    GitLab -->|"Push Webhook"| Server
    Server -->|"GitLab API로 소스 읽기"| GitLab
    Server -->|"문서 / 핀 / 코드 위치 저장"| DB[("MariaDB")]
    Server -->|"페이지 이미지 저장 / 읽기"| Files["서버 로컬 파일 저장소"]
```

- **코드 → 기획서:** IDE가 주석 또는 심볼 매핑에서 SPEC ID를 얻어 서버를 조회한다.
- **기획서 → 코드:** 서버가 GitLab 소스를 분석해 DB에 저장하고, 웹은 DB의 연결 정보를 조회한다.
- 문서 원본에서 만든 **페이지 이미지는 파일 저장소**, 문서·핀·코드 위치는 **DB**에 있다.
- VS Code는 주석 파일 인덱스를 작성한다. 서버가 인덱스를 참고해 위치와 복구 상태를 DB에 저장하는 작업은 T3-08에서 다룬다(C-39/40).

## 관련 기준 문서

- [결정 사항](../DECISIONS.md), [에이전트 판단](../JUDGMENTS.md)
- [SPEC API 계약](../step1/00-overview.md), [주석 형식](../spec-comment-format.md)
- [심볼 매핑 JSON 형식](../spec-link-file-format.md), [후속 주석 인덱스 계약](../spec-comment-index-format.md)
- [Step 3 스캔 개요](../step3/00-overview.md)
- [클라우독 SSO 아키텍처·도입 계획](../sso-integration-plan.md)
