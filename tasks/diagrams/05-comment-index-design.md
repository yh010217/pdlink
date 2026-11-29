# 주석 인덱스와 정합성 복구

[목차](README.md) · **VS Code 자동 갱신은 구현 완료, IntelliJ와 서버 정합성 복구는 후속 설계** (C-39/40).
기존 심볼 매핑(T3-06/07)과 병행한다. 여기서는 주석 연결의 발견·저장·복구를 다룬다.

## 핵심 규칙

1. 주석의 원본은 소스 코드다. JSON의 파일 목록은 **보조 인덱스**라서 누락될 수 있다.
2. IDE가 인덱스를 갱신한다. 서버는 GitLab을 읽고 **결과를 자기 DB에만 저장**한다.
3. 인덱스와 소스는 동일한 대상 커밋 SHA로 읽는다. 줄 번호는 서버에서 계산한다.
4. 변경 파일은 인덱스 등록 여부와 관계없이 검사한다. 발견한 미등록 파일도 DB에서 추적한다.
5. 최초 연결·DB 유실·증분 비교 불가 시에는 지원 대상 소스의 **누락 없는 초기 발견**이 필요하다.
6. 분석 결과·발견 파일 추적 정보·마지막 성공 SHA는 일관되게 확정한다. 불완전한 분석은 성공으로 기록하지 않는다.

주석 인덱스 계약은 [형식 문서](../spec-comment-index-format.md)를 따른다.
발견 파일의 DB 저장 구조와 재확인 주기는 [T3-08](../step3/T3-08-comment-index-recovery.md)에서 구체화한다.
기존 심볼 매핑의 `links[].symbol`을 주석 위치 저장용으로 바꾸는 것은 아니다.

## 1. 주석 입력과 IDE의 파일 인덱스 관리

```mermaid
sequenceDiagram
    actor U as 개발자
    participant I as IDE 플러그인
    participant L as 로컬 소스 파일
    participant J as .devpbara/comment-index.json
    participant G as GitLab

    U->>L: @spec 주석 붙여넣기 / 입력 / 삭제
    U->>L: 파일 저장
    L-->>I: 파일 저장 이벤트
    I->>L: 저장된 파일의 @spec 확인
    alt 주석이 하나 이상 있음
        I->>J: 파일 경로 추가 또는 유지
    else 주석이 없음
        I->>J: 해당 파일 경로 제거
    end
    U->>G: 코드와 인덱스를 함께 커밋 / Push
    Note over I,J: 줄 번호를 저장하지 않아 코드의 줄 이동만으로 JSON을 수정하지 않음
    Note over U,G: 플러그인 미설치 또는 JSON 커밋 누락은 서버의 변경 파일 검사로 보완
```

## 2. 최초 연결 또는 DB 복구: 누락된 기존 주석 발견

```mermaid
sequenceDiagram
    participant S as 서버 스캐너
    participant G as GitLab API
    participant DB as MariaDB

    S->>G: 대상 브랜치의 HEAD 조회
    G-->>S: 이번 분석의 고정 SHA H
    S->>G: 인덱스 JSON을 H 기준으로 읽기 (있으면)
    S->>G: 지원 대상 소스의 주석 후보를 누락 없이 발견
    Note over S,G: 검색이 H의 범위를 완전히 보장하지 못하면 H의 소스 파일 순회로 보완
    loop 후보 파일과 인덱스 파일의 합집합
        S->>G: H 기준 원문 읽기
        G-->>S: 소스 내용 또는 확인된 파일 없음
        S->>S: @spec의 SPEC ID와 줄 번호 계산
        S->>S: 발견 파일과 연결 결과 누적
    end
    alt 필요한 파일을 모두 성공적으로 확인
        S->>DB: BEGIN
        S->>DB: 해당 프로젝트의 주석 연결과 추적 파일 확정
        S->>DB: last_scanned_sha = H, SUCCEEDED
        S->>DB: COMMIT
    else 통신 오류 등으로 분석 불완전
        S->>DB: 실패 상태 기록, 기존 성공 SHA 유지
    end
```

초기 발견은 **현재 커밋의 상태**를 만드는 작업이다. 과거 모든 커밋을 훑는 것은 아니다.
파일 크기·언어 등 지원 범위는 명시해야 하며, API 실패를 주석이 없는 파일로 취급하지 않는다.
프로젝트 주석 결과를 교체할 때도 별도의 심볼 매핑 연결을 잘못 삭제하지 않아야 한다.

## 3. Push 또는 재시작: JSON에 없는 변경 파일도 따라잡기

```mermaid
sequenceDiagram
    participant T as Webhook / 재시작 확인 / 재확인 작업
    participant S as 프로젝트별 직렬 스캐너
    participant DB as MariaDB
    participant G as GitLab API

    T->>S: 프로젝트 동기화 요청
    S->>DB: 마지막 성공 SHA A와 기존 추적 파일 읽기
    S->>G: 현재 대상 브랜치 HEAD 조회
    G-->>S: 고정 대상 SHA H
    alt A와 H가 같음
        S-->>T: 이미 동기화됨
    else 성공 SHA 없음 또는 비교 불가 / 이력 변경
        S->>S: 초기 발견 절차로 전환
    else 증분 분석 가능
        S->>G: A와 H compare, 인덱스 JSON을 H 기준으로 읽기
        G-->>S: 변경 목록과 인덱스
        S->>S: 변경 소스와 인덱스 변경의 영향 범위 결정
        Note over S,G: 미등록 파일도 변경 목록에 있으면 검사
        loop 영향받은 파일
            opt 파일 삭제 또는 이름변경의 이전 경로
                S->>S: 해당 경로의 연결과 추적 정보 제거 예약
            end
            opt 현재 경로에 소스 파일 존재
                S->>G: H 기준 원문 읽기
                G-->>S: 소스 내용
                S->>S: 주석 위치 재계산, 해당 파일 결과 교체 예약
                Note over S,DB: 주석이 사라졌으면 기존 연결 제거, 새 미등록 파일이면 추적 추가
            end
        end
        alt 필요한 분석이 모두 성공
            S->>DB: BEGIN
            S->>DB: 영향받은 연결과 추적 파일 갱신
            S->>DB: last_scanned_sha = H, SUCCEEDED
            S->>DB: COMMIT
        else 분석 실패
            S->>DB: 실패 상태 기록, 성공 SHA A 유지
        end
    end
```

- 서버가 꺼져 있는 동안 A 이후 여러 번 Push되어도, 재시작 시 **A → 현재 H**를 비교한다.
- Webhook은 동기화를 깨우는 신호다. 중복·순서 역전 이벤트가 와도 프로젝트별 직렬 처리와 현재 HEAD 확인으로 성공 지점을 과거로 되돌리지 않는다.
- 기준 SHA로 비교할 수 없거나 compare 결과가 불완전하면 초기 발견으로 복구한다.
- 일반 증분에서는 영향받은 파일만 다시 읽는다. 전체 재검증 시에는 **인덱스 + DB에서 발견한 파일**도 후보에 포함하고, 복구용 발견 절차로 인덱스 밖의 오래된 주석까지 확인한다.
- 인덱스에서 파일 경로만 지웠다고 실제 주석 연결을 지우지 않는다. 소스의 주석 삭제·파일 삭제를 확인해 반영한다.
- 변경되지 않은 연결은 기존의 정확한 커밋 SHA를 유지할 수 있다. `last_scanned_sha`는 프로젝트가 어디까지 반영됐는지를 나타내며 모든 연결 행의 SHA가 같다는 뜻은 아니다.

## 4. 처리 중 서버가 꺼진 경우

```mermaid
flowchart TD
    Start["마지막 성공 SHA = A, 분석 대상 = H"] --> Analyze["GitLab 원문 분석, 아직 결과 미확정"]
    Analyze --> Commit["결과 + 추적 파일 + 성공 SHA를 한 트랜잭션으로 확정"]
    Analyze -->|"분석 중 종료"| Retry["재시작: DB의 성공 SHA는 A, 다시 A → 현재 HEAD 분석"]
    Commit -->|"COMMIT 전에 종료"| Rollback["DB 롤백, 성공 SHA는 A"]
    Rollback --> Retry
    Commit -->|"COMMIT 완료"| Done["결과와 성공 SHA = H가 함께 유지"]
    Done --> Restart["재시작: H부터 현재 HEAD까지 확인"]
```

네트워크로 소스를 읽는 동안 DB 트랜잭션을 길게 잡지 않고, 결과를 확정하는 단계만 묶는다.
이 설계는 기존 파일별 저장·별도 성공 SHA 저장 흐름을 보완하는 것이며, 아직 구현된 보장은 아니다.

## 정합성 확인 시나리오

| 상황 | 기대 동작 |
|---|---|
| 플러그인 없이 새 파일에 주석을 붙여 Push | 변경 목록에서 발견, 연결과 추적 파일을 DB에 저장 |
| JSON에 없고 오래전부터 있던 주석, 서버 최초 연결 | 초기 발견 과정에서 확인 |
| 서버 종료 중 Push, Webhook 유실 | 재시작 때 마지막 성공 SHA부터 따라잡기 |
| JSON에서 경로만 삭제, 소스 주석은 유지 | 기존 연결 유지 |
| 주석 삭제 / 파일 삭제 / 이름변경 | 기존 경로 결과 제거 또는 새 경로로 재분석 |
| 분석 도중 API 실패 / 서버 종료 | 성공 SHA를 진전시키지 않고 재시도 |
| DB 유실 또는 이력 변경으로 비교 불가 | 초기 발견부터 다시 구성 |

## 후속 구현 작업

- [T2-09: VS Code 주석 인덱스 자동 동기화](../step2/T2-09-comment-index.md)
- [T4-09: IntelliJ 주석 인덱스 자동 동기화](../step4/T4-09-comment-index.md)
- [T3-08: 서버 주석 인덱스·정합성 복구](../step3/T3-08-comment-index-recovery.md) — T3-06 BE 통합 후 진행. T3-07 FE와는 독립적으로 착수 가능.
