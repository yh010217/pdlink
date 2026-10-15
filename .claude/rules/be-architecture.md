# BE 아키텍처 규칙 (web/server, Spring) — 에이전트용 요약

> 원문: 루트 `BE architecture guide.md`. 이 파일은 원문을 **에이전트가 바로 적용할 수 있게** 재정리한 것. 충돌 시 원문 우선, 원문에 없는 pdlink 적용 해석은 §7에 따로 표시.

## 0. 한 줄 원칙

**비즈니스 규칙 → Domain / 유스케이스 흐름·트랜잭션 → Service / DB·파일·외부 API → 인터페이스 뒤 구현체.**
그 외 구간은 단순하게. 이점이 불분명한 인터페이스·계층·DTO는 만들지 않는다.

## 1. 패키지 구조

도메인별 패키지 → 그 안에 계층. **필요한 하위 패키지만** 만든다.

```text
{base}
├── {domain}/
│   ├── controller/   XxxController
│   ├── service/      XxxService (구체 클래스, 인터페이스 없음)
│   ├── domain/       Xxx, XxxPolicy, XxxCalculator, 값 객체 — 순수 Java
│   ├── repository/   XxxRepository(interface), XxxRepositoryImpl,
│   │                 XxxJpaRepository(Spring Data), XxxJpaEntity
│   ├── mapper/       XxxMapper (Entity↔Domain, Domain→DTO)
│   └── dto/          XxxRequest, XxxResponse
├── infrastructure/   외부 기술 구현체 (예: storage/LocalFileStorage)
└── common/           여러 도메인이 쓰는 범용 기능만 (에러 포맷, 설정 등). 비즈니스 로직 금지
```

**만들지 않는 것 (요청 없으면):** `port/in`·`port/out`, Service 인터페이스, 도메인별 Gradle 모듈, 계층마다 DTO, Facade/UseCase/Adapter 계층.

## 2. 계층별 규칙

| 계층 | 한다 | 하지 않는다 |
|---|---|---|
| **Controller** | 요청 수신·형식 검증(`@Valid`), Service 호출, 상태코드·Response DTO 구성 | 비즈니스 규칙, 영속성 처리. (Service 구체 클래스 직접 주입 OK) |
| **Service** | Repository로 조회/저장, 여러 도메인 객체 조율, `@Transactional` 경계, 외부 시스템 호출 조율 | 규칙의 세부 판단 (→ Domain/Policy로) |
| **Domain** | 상태 + 행위, 불변식 검증, 상태 변경 가능 여부 판단, 핵심 계산 | Spring/JPA 어노테이션·의존, HTTP/파일/외부 API 접근. setter로 상태 개방 |
| **Policy / Calculator / Domain Service** | 여러 도메인 객체에 걸친 규칙, 독립 계산 — 가능하면 순수 Java | "클래스가 길어서" 분리 |
| **Mapper** | 필드 복사, 타입 변환, 객체 재조립 | 새로운 비즈니스 판단 (필요하면 Domain 생성 메서드 호출) |
| **JPA Entity** | DB 매핑, 연관관계 설정 등 단순 편의 메서드 | 핵심 비즈니스 규칙. Repository 구현 밖으로 노출 |
| **Repository** | 인터페이스는 기술 중립, **Domain 객체 반환**. 구현체가 JpaRepository + Mapper 사용 | 유스케이스 수행, Response DTO 의존 |

Service 표준 흐름:
```java
@Transactional
public void confirm(Long id) {
    Order order = orderRepository.findById(id).orElseThrow(OrderNotFoundException::new);
    order.confirm();              // 규칙은 Domain이
    orderRepository.save(order);  // 명시적 저장 (dirty checking에 기대지 않음)
}
```

## 3. 영속성 주의점

- Domain ≠ JPA Entity. Domain 상태 변경은 **자동 반영 안 됨 → 항상 `repository.save()`**.
- `RepositoryImpl.save()`는 신규/기존을 구분: 기존이면 ID·`@Version`·연관관계를 보존하며 갱신 (매번 새 Entity로 덮어쓰지 말 것).
- 의미 있는 도메인 규칙이 없는 아주 단순한 데이터는 Domain/Entity 중복 생략 가능 — 단, Entity가 Controller/Service로 새지 않게.

## 4. DTO / 조회

- DTO 변환은 경계(외부 API, 노출 제한, 구조 차이)에서만. 이점 없으면 같은 객체 전달.
- 조회 흐름: `Controller → Service → Repository(I/F) → Impl → JpaRepository → Entity → Domain → Service → Response DTO → Controller`
- 복잡 조회는 Impl 안에서 Projection/QueryDSL 허용. 단 반환은 Domain 또는 **API와 분리된 조회 모델**. Repository가 `XxxResponse`를 import하면 위반.

## 5. Aggregate / 트랜잭션 / 도메인 간 호출

- Aggregate = 함께 일관성을 지켜야 하는 묶음. 내부 객체 변경은 **Root 메서드로만** (`order.addItem(...)`). 별도 `AggregateRoot` 클래스 불필요.
- 경계는 불변식 기준. 연관관계가 있다는 이유만으로 묶지 않음. 비대해지지 않게.
- 트랜잭션은 Service 유스케이스 단위. 여러 Aggregate를 한 트랜잭션에서 변경하는 것 허용.
- 동시성은 트랜잭션과 별개 → 유니크 제약 / 낙관적 락 / 비관적 락으로 따로 처리.
- 외부 API 등 DB 트랜잭션으로 원자성 보장 불가한 작업은 실패·재시도 정책 별도 설계.
- 도메인 간 Service 호출 허용 (`SpecService → DocumentRepository` 등). **순환 의존 금지**, 다른 도메인 내부 구현 깊이 의존 지양.

## 6. DIP 적용표

| 의존 | DIP(인터페이스) |
|---|---|
| Controller → Service | ✕ |
| Service → Domain | ✕ |
| Service → Policy/Calculator | 필요 시 |
| Service → Repository | ○ 기본 |
| Service → 파일 저장소 / 외부 API / AI / 메일·알림 | ◎ 적극 |

- 인터페이스 이름·메서드는 **앱이 필요한 기능** 기준 (`FileStorage.save/load/delete`), 기술 이름(`S3`, `Jpa`) 기준 X.
- 인터페이스 도입 신호: 기술 미정 / 교체 가능성 / 테스트 어려움 / 외부 장애·포맷이 내부로 전파 / 기술·비즈니스 분리 필요.
- Fake·InMemory 구현체는 **필요할 때만**. Spring Profile 또는 명시적 설정으로 구분, 운영에서 쓰이지 않게.

## 7. pdlink 적용 (원문에 없는 해석 — 초안, 사용자 확인 대상)

| 도메인 패키지 | 내용 |
|---|---|
| `document` | `Document`(Root) + `Page`. 페이지는 **추가만** (C-10) → `document.addPage(...)`가 pageNumber 연속 부여 |
| `spec` | `Spec`(별도 Aggregate, docId+pageNumber 참조). 값 객체 `SpecPosition`이 0~1 범위·min/max 정규화·최소 크기 검증 (C-01). `delete()`는 soft delete, 삭제된 Spec 수정 불가 (C-11) |
| `user` / `auth` | 사용자, 로그인. JWT 발급·검증은 인터페이스 뒤로 (외부 라이브러리 + refresh 확장 지점, C-09) |
| `infrastructure/storage` | `FileStorage` 인터페이스 + `LocalFileStorage` (루트 경로 설정 주입, C-08) |
| `infrastructure/` (추후) | PDF→이미지 변환, 이미지 리사이즈 — D-05 결정 후 인터페이스로 |
| `common` | 공통 에러 포맷 `{ error: { code, message } }`, 예외 핸들러, 보안·CORS 설정 |

- 의존 방향: `spec → document` (O), `document → spec` (핀 개수 등 필요 시 조회 모델로, 순환 금지).
- `GET /api/specs/{specId}` 계약 JSON(C-04)은 SpecService가 Spec + Document/Page를 조회 → Mapper가 `SpecDetailResponse`로 조립.
- `SPEC-n`/`DOC-n` 발급: DB 기반(시퀀스 또는 카운터) + 유니크 제약으로 동시성 보장 (T1-02).
- `{base}` 패키지명: `com.devpbara` (C-19).

## 8. 새 클래스/인터페이스 만들기 전 체크

1. 이 로직은 어느 책임인가? → Domain이 직접 하는 게 자연스러우면 Domain으로
2. 여러 객체에 걸친 규칙? → Policy/Domain Service. 단순 계산? → Calculator. 변환? → Mapper
3. 같은 책임인데 길기만 함? → **private 메서드 분리**로 끝 (새 클래스 X)
4. 새 추상화가 실제로 의존성을 줄이거나 변경을 격리하는가? 아니면 만들지 않음
5. 단, **외부 기술 경계 · 비즈니스 불변식 · 트랜잭션 일관성**은 단순화 이유로 생략 금지

## 9. 테스트

- Domain / Policy / Calculator: Spring 없이 순수 단위 테스트
- Service: Fake 또는 Mock 의존성으로 유스케이스 검증
- RepositoryImpl: 실제 JPA + DB 통합 테스트
- 파일 저장소·외부 API 구현체: 별도 통합 테스트
- 테스트를 위해 내부 클래스마다 인터페이스 추가 금지. Fake 테스트 통과 ≠ 실제 통합 검증
