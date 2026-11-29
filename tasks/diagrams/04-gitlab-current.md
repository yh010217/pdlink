# 현재 GitLab 스캔과 조회

[목차](README.md) · **현재 main 구현**. [주석 인덱스·복구 후속 설계](05-comment-index-design.md)와 구분한다.

## 1. Push 수신부터 주석 위치 저장까지

```mermaid
sequenceDiagram
    participant G as GitLab
    participant W as Webhook API / 서비스
    participant Q as 단일 스레드 메모리 대기열
    participant S as GitLabScanService
    participant DB as MariaDB

    G->>W: POST /api/gitlab/webhook (Push Hook, secret)
    W->>W: secret 검증, 이벤트 / 대상 브랜치 확인
    W->>DB: 프로젝트 확인 또는 자동 등록
    alt 유효한 대상 Push
        W->>Q: projectId와 after SHA로 스캔 예약
        W-->>G: 202 QUEUED
        Q->>S: 순차 스캔 실행
        S->>DB: 마지막 성공 SHA 조회, RUNNING 기록
        opt 증분 분석이 가능한 이전 성공 SHA가 있음
            S->>G: compare 마지막 성공 SHA와 after SHA
            G-->>S: 변경 목록 또는 비교 범위 초과
        end
        alt 최초 분석 또는 증분 비교 범위 초과
            S->>G: 프로젝트 검색 API로 @spec 포함 파일 찾기
            opt 검색 API 실패
                S->>G: 전체 파일 목록 조회 후 대상 확장자 필터
            end
            loop 후보 파일
                S->>G: 대상 SHA의 파일 읽기
                S->>S: @spec 파싱, SPEC ID와 줄 번호 계산
            end
            S->>DB: 프로젝트의 연결 전체 교체 (트랜잭션)
        else 증분 분석 가능
            loop 변경 파일
                opt 삭제 또는 이름변경
                    S->>DB: 이전 경로의 연결 삭제
                end
                opt 삭제되지 않은 대상 소스
                    S->>G: after SHA의 파일 읽기
                    S->>S: @spec 파싱
                    S->>DB: 해당 파일의 연결 교체 (파일별 트랜잭션)
                end
            end
        end
        S->>DB: 성공 상태와 last_scanned_sha 저장 (별도 저장)
    else 대상이 아닌 이벤트
        W-->>G: 202 IGNORED
    end
```

- 증분 스캔은 JSON 등록 여부와 무관하게 변경된 대상 소스를 읽는다. 현재는 주석 인덱스 자체가 없다.
- 파일이 삭제되거나 주석이 없어지면 기존 연결을 제거한다.
- 각 연결은 읽은 소스의 `commit_sha`를 가진다. 변경되지 않은 파일의 연결은 이전 커밋 SHA를 유지할 수 있다.
- 검색 후보는 브랜치 이름으로 얻고 원문은 SHA로 읽는 현재 구현이다. 후속 초기화 설계에서는 후보 발견도 대상 SHA에 대해 누락이 없도록 해야 한다.

### 현재 구현과 후속 설계의 차이

| 항목 | 현재 main | 합의한 후속 설계 |
|---|---|---|
| 스캔 트리거 | Push Webhook, 관리자 수동 스캔 | 재시작 시 누락 확인 추가 |
| 대기열 | 메모리, 재시작 시 대기 작업 유실 | 마지막 성공 SHA와 현재 HEAD 비교로 복구 |
| 실패 시 처리 | FAILED 기록, 성공 SHA 유지. 앞서 저장된 파일은 이미 반영됐을 수 있음 | 결과·추적 정보·성공 SHA를 일관되게 확정 |
| 최초 발견 | 검색, 검색 실패 시 전체 파일 순회 | 지원 범위 내 누락 없는 초기 발견 후 증분 전환 |
| 주석 인덱스 | 없음 | 파일 목록을 보조 인덱스로 사용 |

## 2. 웹에서 연결된 코드 조회

```mermaid
sequenceDiagram
    actor U as 기획자
    participant W as 웹 핀 패널
    participant S as SpecLinkService
    participant DB as MariaDB
    participant G as GitLab 웹 화면

    U->>W: 핀의 연결된 코드 열기
    W->>S: GET /api/specs/SPEC-n/links (JWT)
    S->>DB: spec_links와 gitlab_projects 조회
    DB-->>S: 파일, 줄 번호, 연결별 커밋 SHA, 프로젝트 URL
    S-->>W: 커밋에 고정된 GitLab 라인 링크 목록
    W-->>U: 연결된 코드 표시
    U->>G: 링크 클릭, blob/commit_sha/file_path#L번호 열기
    Note over W,G: GET 조회는 DB를 읽음. 새 스캔이나 GitLab JSON 변경은 하지 않음
```

문서 카드의 **코드 확인** 창은 현재 문서의 핀 목록을 읽고, 핀별 위 API를 최대 4개씩 동시에 호출한다.
이를 문서당 한 번의 요청으로 바꾸는 것이 T1-19다.

## 코드 근거

- [Webhook Controller](../../web/server/src/main/java/com/devpbara/gitlab/controller/GitLabWebhookController.java)
- [Webhook 서비스](../../web/server/src/main/java/com/devpbara/gitlab/service/GitLabWebhookService.java)
- [메모리 대기열](../../web/server/src/main/java/com/devpbara/gitlab/service/GitLabScanQueue.java)
- [스캐너](../../web/server/src/main/java/com/devpbara/gitlab/service/GitLabScanService.java)
- [연결 저장소와 트랜잭션](../../web/server/src/main/java/com/devpbara/gitlab/repository/SpecLinkRepositoryImpl.java)
- [조회 서비스](../../web/server/src/main/java/com/devpbara/gitlab/service/SpecLinkService.java)
- [문서 코드 확인 창](../../web/client/src/features/view-code-links/DocumentCodeLinksDialog.tsx)
