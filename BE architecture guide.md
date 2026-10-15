# Spring Boot 프로젝트 아키텍처 규칙

> **목적:** 도메인 중심 설계를 통해 비즈니스 로직의 응집도를 높이고, 외부 기술에 대한 의존성을 줄이면서도 불필요한 추상화와 복잡성을 방지한다.

## 1. 기본 설계 철학

이 프로젝트는 **도메인 중심의 실용적인 계층형 아키텍처**를 채택한다.

DDD, Clean Architecture, Hexagonal Architecture의 유용한 원칙을 선택적으로 활용하되, 특정 아키텍처의 모든 규칙을 강제하지 않는다.

핵심 원칙은 다음과 같다.

1. **도메인 중심:** 비즈니스 규칙은 가능한 한 Domain 객체에 배치한다.
2. **외부 의존성 격리:** DB, 파일 저장소, 외부 API 등 기술적 의존성은 인터페이스를 통해 분리한다.
3. **실용적인 추상화:** 변경 가능성이나 책임 분리가 명확하지 않은 곳에 불필요한 인터페이스와 계층을 만들지 않는다.
4. **명확한 책임:** Controller, Service, Domain, Repository, Mapper 등의 역할을 구분한다.
5. **유연한 경계:** 모든 계층 사이에 DTO 변환이나 DIP를 강제하지 않는다.
6. **점진적인 확장:** 현재 필요한 수준에서 설계하고, 복잡도가 증가하면 구조를 확장한다.

설계의 목적은 아키텍처 자체를 엄격하게 지키는 것이 아니라, **변경에 유연하고 이해하기 쉬운 코드를 작성하는 것**이다.

---

## 2. 프로젝트 및 패키지 구조

### 2.1 도메인 중심 패키지 구조

기능 또는 도메인별로 패키지를 분리하고, 각 도메인 내부에는 MVC와 유사한 계층형 구조를 적용한다.

```text
com.example.project
├── order
│   ├── controller
│   ├── service
│   ├── domain
│   │   ├── Order.java
│   │   ├── OrderItem.java
│   │   └── OrderPolicy.java
│   ├── repository
│   │   ├── OrderRepository.java
│   │   ├── OrderRepositoryImpl.java
│   │   ├── OrderJpaRepository.java
│   │   └── OrderJpaEntity.java
│   ├── mapper
│   │   └── OrderMapper.java
│   └── dto
│       ├── OrderRequest.java
│       └── OrderResponse.java
│
├── document
│   ├── controller
│   ├── service
│   ├── domain
│   ├── repository
│   ├── mapper
│   └── dto
│
├── infrastructure
│   └── storage
│       ├── S3FileStorage.java
│       └── LocalFileStorage.java
│
└── common
```

- 모든 도메인이 동일한 하위 패키지를 반드시 가져야 하는 것은 아니다.
- 실제로 필요한 역할만 패키지로 분리한다.
- 공통 패키지에는 여러 도메인에서 사용하는 범용 기능만 배치한다.
- `common`이 비즈니스 로직을 무분별하게 모으는 공간이 되지 않도록 한다.
- 외부 기술 구현체는 필요에 따라 `infrastructure`로 분리할 수 있다.

### 2.2 과도한 계층 분리 지양

초기에는 다음 구조를 강제하지 않는다.

- `port/in`, `port/out` 분리
- 모든 Service에 대한 인터페이스
- 모든 도메인의 별도 모듈화
- 모든 계층 사이의 별도 DTO
- 불필요한 Facade, UseCase, Adapter 계층

필요한 경우 점진적으로 도입한다.

---

## 3. 계층별 책임

### 3.1 Controller

Controller는 HTTP 요청과 응답 처리를 담당한다.

**주요 책임**
- 요청 데이터 수신 및 기본적인 형식 검증
- Service 호출
- HTTP 응답 및 상태 코드 구성
- API 요청·응답 DTO 처리

Controller에 복잡한 비즈니스 규칙이나 영속성 처리 로직을 작성하지 않는다.

Controller에서 Service 구현체를 직접 의존하는 것은 허용한다. Controller와 Service 사이에 DIP를 강제하지 않는다.

### 3.2 Application Service

Service는 **하나의 유스케이스를 수행하기 위한 흐름을 조율**한다.

**주요 책임**
- Repository를 통한 Domain 객체 조회 및 저장
- 여러 Domain 객체 또는 Aggregate 간 작업 조율
- 트랜잭션 경계 관리
- 외부 시스템 호출 조율
- 유스케이스 수행 순서 관리

Service가 비즈니스 규칙의 세부 구현을 모두 담당하지 않도록 한다.

예를 들어 주문 확정 과정에서는 다음과 같이 역할을 분리한다.

```java
@Transactional
public void confirmOrder(Long orderId) {
    Order order = orderRepository.findById(orderId)
            .orElseThrow(OrderNotFoundException::new);

    order.confirm();

    orderRepository.save(order);
}
```

주문 확정 가능 여부 등의 핵심 규칙은 `Order`가 담당한다.

단, 여러 객체를 조회하고 조합하거나 외부 시스템의 결과를 반영하는 등의 작업은 Service에서 조율할 수 있다.

### 3.3 Domain 객체

Domain 객체는 **상태와 행위를 함께 가지며 비즈니스 규칙을 표현하는 객체**다.

단순히 데이터를 전달하기 위한 구조체가 아니다.

**주요 책임**
- 자신의 상태 관리
- 비즈니스 불변식 유지
- 상태 변경 가능 여부 검증
- 다른 Domain 객체와의 협력
- 도메인의 핵심 계산 및 판단

```java
public class Order {
    private OrderStatus status;
    private List<OrderItem> items;

    public void addItem(OrderItem item) {
        validateModifiable();
        items.add(item);
    }

    public void confirm() {
        if (items.isEmpty()) {
            throw new IllegalStateException();
        }
        status = OrderStatus.CONFIRMED;
    }

    private void validateModifiable() {
        if (status == OrderStatus.CONFIRMED) {
            throw new IllegalStateException();
        }
    }
}
```

**Domain 객체는 가능한 한 순수 Java 객체로 유지한다.**

- Spring Framework에 의존하지 않는다.
- JPA 등 영속성 기술에 의존하지 않는다.
- HTTP, 파일 저장소, 외부 API 등을 직접 다루지 않는다.
- 필요하지 않은 프레임워크 어노테이션을 사용하지 않는다.

Domain 객체 간 협력이나 참조는 허용한다.

### 3.4 Domain Service / Calculator / Policy

비즈니스 로직이 중요하더라도 특정 Domain 객체 하나의 책임으로 보기 어려운 경우에는 별도 컴포넌트로 분리한다.

대표적인 형태는 다음과 같다.

- `PriceCalculator`: 여러 값을 이용한 가격 계산
- `DiscountPolicy`: 할인 정책 판단
- `OrderValidator`: 독립적인 주문 규칙 검증
- `PricingDomainService`: 여러 도메인 객체에 걸친 가격 규칙 처리

이러한 컴포넌트는 가능하면 순수 Java로 구현한다.

**분리 판단 기준**
- 특정 객체 자신의 상태와 불변식을 다룬다면 해당 Domain 객체에 배치한다.
- 여러 Domain 객체에 걸친 비즈니스 규칙이라면 Domain Service 또는 Policy로 분리한다.
- 단순한 계산 로직이라면 Calculator로 분리할 수 있다.
- 조회, 저장, 트랜잭션 등 유스케이스 진행을 위한 작업은 Application Service가 담당한다.

클래스가 길어졌다는 이유만으로 분리하지 않는다.

먼저 책임의 경계를 확인하고, 한 클래스 내의 private 메서드 분리만으로 충분하다면 별도 클래스를 만들지 않는다.

### 3.5 Mapper

Mapper는 객체 사이의 **구조적 변환과 데이터 재조립**을 담당한다.

예시:
- JPA Entity → Domain 객체
- Domain 객체 → JPA Entity
- Domain 객체 → Response DTO
- 여러 값을 조합한 DTO 생성

Mapper에서는 원칙적으로 새로운 비즈니스 판단을 수행하지 않는다.

단순 필드 복사, 자료형 변환, 객체 생성 및 재조립은 Mapper에서 처리한다.

변환 과정에서 비즈니스 규칙 검증이 필요하다면 Domain 객체의 생성 메서드나 관련 도메인 로직을 활용한다.

---

## 4. 영속성과 Repository

### 4.1 Domain 객체와 JPA Entity 분리

Domain 객체와 영속성 Entity는 서로 다른 책임을 갖는다.

| 구분 | Domain 객체 | JPA Entity |
|---|---|---|
| 목적 | 비즈니스 모델 표현 | DB 데이터 매핑 |
| 핵심 책임 | 상태 및 비즈니스 규칙 | 영속성 관리 |
| JPA 의존성 | 없음 | 있음 |
| 비즈니스 행위 | 적극 허용 | 원칙적으로 최소화 |
| 주요 사용 위치 | Service, Domain | Repository 구현 내부 |

JPA Entity에는 영속성 관리와 관련된 단순 편의 메서드를 둘 수 있다.

예를 들어 연관관계 설정이나 영속 상태 갱신을 위한 내부 메서드는 허용한다.

다만 복잡한 비즈니스 규칙과 핵심적인 상태 변경 정책은 Domain 객체에서 관리한다.

이러한 분리를 기본 방향으로 채택하되, 의미 있는 도메인 모델이 없는 극히 단순한 데이터 구조에 대해서는 불필요한 객체 중복을 피할 수 있다.

### 4.2 Repository 인터페이스와 구현체 분리

Application Service는 JPA Repository에 직접 의존하지 않는다.

도메인 관점의 Repository 인터페이스를 사용한다.

```java
public interface OrderRepository {
    Optional<Order> findById(Long id);
    Order save(Order order);
}
```

실제 영속성 구현체는 내부적으로 Spring Data JPA를 사용한다.

```java
@Repository
@RequiredArgsConstructor
public class OrderRepositoryImpl
        implements OrderRepository {

    private final OrderJpaRepository jpaRepository;
    private final OrderMapper mapper;

    @Override
    public Optional<Order> findById(Long id) {
        return jpaRepository.findById(id)
                .map(mapper::toDomain);
    }

    @Override
    public Order save(Order order) {
        OrderJpaEntity entity = mapper.toEntity(order);
        return mapper.toDomain(
                jpaRepository.save(entity)
        );
    }
}
```

위 코드는 책임 분리를 설명하는 예시다. 실제 구현에서는 기존 엔티티의 ID, 버전, 연관관계 및 JPA 영속성 컨텍스트를 고려해 신규 생성과 기존 객체 갱신을 구분해야 한다.

**Repository 설계 원칙**
- Repository 인터페이스는 특정 영속성 기술에 종속되지 않는다.
- 외부에는 Domain 객체를 반환한다.
- JPA Entity는 가급적 Repository 구현 내부에 머무르게 한다.
- 데이터 조회 및 저장에 필요한 매핑은 Repository 구현체 또는 Mapper에서 처리한다.
- Repository의 책임은 데이터 접근과 영속화이지 비즈니스 유스케이스 수행이 아니다.

### 4.3 영속성 변경 반영

Domain 객체는 JPA가 관리하는 객체가 아니므로, 상태 변경만으로 DB에 자동 반영된다고 가정하지 않는다.

```java
Order order = repository.findById(id).orElseThrow();

order.confirm();

repository.save(order);
```

명시적인 저장 흐름을 기본으로 한다.

Repository 구현체에서는 신규 저장, 기존 데이터 수정, 연관관계 변경, 낙관적 락 버전 유지 등을 올바르게 처리해야 한다.

---

## 5. DTO와 조회 구조

### 5.1 모든 계층에서 DTO 변환을 강제하지 않는다

객체가 계층을 통과할 때마다 새로운 DTO로 변환할 필요는 없다.

DTO 변환은 다음과 같은 경우에 사용한다.

- 외부 API와 내부 모델의 경계를 분리해야 하는 경우
- 서로 다른 계층의 책임을 분리할 필요가 있는 경우
- 데이터 노출을 제한해야 하는 경우
- 해당 계층에 필요한 데이터 구조가 다른 경우

변환에 실질적인 이점이 없다면 같은 객체를 전달할 수 있다.

단, DTO 변환을 생략한다는 이유로 JPA Entity가 Controller 또는 Service에 무분별하게 노출되지 않도록 한다.

### 5.2 조회에서도 Repository의 기술 독립성을 유지한다

조회 전용 기능에서도 Repository가 API Response DTO를 직접 알고 있는 구조는 지양한다.

기본적인 흐름은 다음과 같다.

```text
Controller
    ↓
Application Service
    ↓
Repository Interface
    ↓
RepositoryImpl
    ↓
JpaRepository
    ↓
JPA Entity
    ↓
Domain 객체로 변환
    ↓
Service
    ↓
Response DTO 변환
    ↓
Controller
```

복잡한 조회에서는 성능을 위해 Repository 내부에서 Projection이나 QueryDSL 등을 활용할 수 있다.

다만 외부에 반환하는 타입은 원칙적으로 Domain 객체 또는 API 표현과 분리된 조회 모델로 유지한다.

조회 모델을 사용할 경우에도 Repository가 Controller의 Response DTO에 직접 의존하지 않도록 한다.

---

## 6. Aggregate와 트랜잭션

### 6.1 Aggregate의 정의

Aggregate는 **함께 일관성을 유지해야 하는 Domain 객체들의 묶음**이다.

Aggregate Root는 해당 묶음의 주요 상태 변경을 통제한다.

예를 들어 주문과 주문 상품이 하나의 Aggregate라면 `Order`를 Root로 설정할 수 있다.

```text
Order (Aggregate Root)
    ├── OrderItem
    └── OrderItem
```

외부에서는 가능한 한 Root를 통해 내부 객체를 변경한다.

```java
order.addItem(item);
order.changeItemQuantity(itemId, quantity);
order.confirm();
```

내부 객체의 상태를 외부에서 임의로 변경하여 Aggregate의 비즈니스 규칙을 우회하는 행위는 지양한다.

Aggregate Root라는 이름의 별도 클래스를 만들 필요는 없다.

기존 Domain 객체가 그 역할을 수행하면 된다.

### 6.2 Aggregate 설계 원칙

- 비즈니스 불변식과 데이터 일관성을 기준으로 경계를 결정한다.
- 단순히 연관관계가 있다는 이유만으로 하나의 Aggregate로 묶지 않는다.
- Root는 내부 객체의 주요 변경을 통제한다.
- 하나의 Aggregate가 지나치게 커지지 않도록 주의한다.
- 모든 객체에 Aggregate 개념을 강제로 적용하지 않는다.

### 6.3 트랜잭션 관리

트랜잭션은 기본적으로 Application Service의 유스케이스 단위에서 관리한다.

```java
@Transactional
public void placeOrder(...) {
    // 조회
    // 도메인 규칙 실행
    // 저장
}
```

하나의 Aggregate만 변경해야 한다는 규칙을 강제하지 않는다.

여러 Aggregate를 함께 변경해야 하고 원자성이 요구되는 경우에는 하나의 트랜잭션으로 처리할 수 있다.

다만 트랜잭션과 동시성 제어는 별개의 문제다.

동시성으로 인한 데이터 불일치 가능성이 있는 경우 비관적 락, 낙관적 락, 유니크 제약 등의 적절한 수단을 적용한다.

외부 API 호출처럼 DB 트랜잭션만으로 원자성을 보장할 수 없는 작업은 별도로 실패 및 재시도 정책을 설계한다.

---

## 7. 도메인 간 의존성과 호출

도메인 간 호출에 과도한 제약을 두지 않는다.

예를 들어 `OrderService`가 `MemberService`를 참조하는 것은 허용할 수 있다.

**기본 원칙**
- 순환 의존성을 만들지 않는다.
- 도메인 간 호출 자체를 금지하지 않는다.
- 공유되는 기능 때문에 불필요하게 계층을 추가하지 않는다.
- 다른 도메인의 내부 구현 세부사항에 깊게 의존하는 것은 지양한다.
- 의존 관계가 복잡해지면 상위 조율 Service나 별도 컴포넌트 분리를 검토한다.

도메인 분리는 독립성을 극대화하기 위한 목적이 아니라, 비즈니스 책임을 구분하고 코드의 응집도를 높이기 위한 수단이다.

---

## 8. 외부 의존성과 DIP

### 8.1 외부 기술 경계에는 DIP를 적극 적용한다

DB, 파일 저장소, 외부 API, AI 모델, 이메일 발송 등 외부 기술에 의존하는 주요 기능은 인터페이스로 추상화한다.

| 의존 관계 | 적용 원칙 |
|---|---|
| Controller → Service | DIP 강제하지 않음 |
| Service → Domain 객체 | DIP 강제하지 않음 |
| Service → Calculator/Policy | 필요에 따라 적용 |
| Service → Repository | 기본 적용 |
| Service → 파일 저장소 | 적극 적용 |
| Service → 외부 API | 적극 적용 |
| Service → AI 모델 | 적극 적용 |
| Service → 이메일·알림 | 적극 적용 |

핵심 기준은 외부 기술의 변경이나 장애가 비즈니스 로직에 직접 영향을 주지 않도록 경계를 만드는 것이다.

인터페이스는 `S3`, `JPA` 등 특정 기술의 동작보다 애플리케이션이 요구하는 기능을 중심으로 정의한다.

### 8.2 파일 저장소 예시

```java
public interface FileStorage {
    StoredFile save(FileContent content);
    FileContent load(String key);
    void delete(String key);
}
```

구현체는 필요에 따라 다음과 같이 구성할 수 있다.

```text
FileStorage (interface)
    ├── S3FileStorage
    ├── LocalFileStorage
    └── InMemoryFileStorage
```

Service는 실제 구현 기술을 알 필요가 없다.

외부 저장소를 변경하더라도 Service와 Domain 객체의 변경을 최소화한다.

### 8.3 미정 외부 기술과 Fake 구현체

아직 실제 외부 기술이 결정되지 않았거나 인프라가 준비되지 않은 경우에도 인터페이스를 먼저 정의할 수 있다.

개발과 테스트를 진행하기 위해 다음 형태의 대체 구현체를 사용할 수 있다.

- Fake 구현체
- InMemory 구현체
- 테스트 목적의 Stub 또는 Mock

다만 모든 인터페이스에 Fake 구현체를 의무적으로 만들지 않는다.

필요한 경우에만 도입한다.

Fake 구현체와 실제 구현체는 Spring Profile 또는 명시적인 설정으로 구분한다.

임시 구현체가 실제 운영 환경에서 의도하지 않게 사용되지 않도록 한다.

또한 Fake 테스트만으로 실제 외부 시스템과의 통합이 검증됐다고 판단하지 않는다.

### 8.4 추상화의 적용 기준

다음과 같은 경우 인터페이스 분리를 우선적으로 고려한다.

- 구현 기술이 아직 결정되지 않았다.
- 다른 구현체로 교체할 가능성이 있다.
- 외부 시스템에 의존하여 테스트가 어렵다.
- 외부 시스템 장애나 응답 형식이 내부 코드로 전파된다.
- 기술적인 구현과 비즈니스 로직의 책임을 분리해야 한다.

반대로 단순 내부 계산기나 문자열 변환기처럼 구현 변경 가능성이 낮고 별도 추상화의 이점이 없다면 인터페이스를 강제하지 않는다.

---

## 9. 클래스 및 메서드 분리 기준

하나의 클래스에 지나치게 많은 책임이 집중되지 않도록 한다.

특히 Application Service가 모든 비즈니스 로직을 처리하는 구조를 피한다.

### 분리 우선순위

1. 먼저 해당 로직이 현재 클래스의 책임인지 판단한다.
2. Domain 객체의 책임이라면 Domain 객체로 이동한다.
3. 여러 객체에 걸친 독립적인 규칙이라면 Domain Service나 Policy로 분리한다.
4. 단순 계산 로직이라면 Calculator로 분리할 수 있다.
5. 데이터 변환이라면 Mapper로 분리한다.
6. 여전히 같은 책임에 속하지만 코드가 길다면 메서드 분리를 우선 고려한다.

한 곳에서만 호출하는 메서드라도 가독성을 높이고 의미 있는 작업 단위를 표현한다면 분리할 수 있다.

메서드를 분리한다는 이유만으로 새로운 클래스를 만들 필요는 없다.

**클래스 분리는 책임을 기준으로, 메서드 분리는 작업 단위와 가독성을 기준으로 판단한다.**

---

## 10. 테스트 및 구현 검증

테스트 구조는 아키텍처의 책임 분리와 일치하도록 구성한다.

- Domain 객체의 핵심 규칙은 가능한 한 Spring 없이 단위 테스트한다.
- Calculator와 Policy는 외부 인프라 없이 테스트할 수 있도록 설계한다.
- Application Service의 유스케이스는 Fake 또는 Mock 의존성을 이용해 검증할 수 있다.
- Repository 구현체는 실제 JPA 및 DB 동작을 검증하는 통합 테스트를 수행한다.
- 외부 파일 저장소 및 API 구현체는 별도의 통합 테스트로 검증한다.

테스트를 위해 모든 내부 클래스에 인터페이스를 추가하지 않는다.

또한 Fake를 사용한 테스트와 실제 인프라를 사용하는 테스트는 검증 목적이 다르다는 점을 명확히 구분한다.

---

## 11. 아키텍처 의사결정 원칙

새로운 클래스, 인터페이스, 계층을 도입하기 전에 다음 질문을 검토한다.

1. 이 로직은 어떤 책임에 속하는가?
2. Domain 객체가 직접 처리하는 편이 자연스럽지 않은가?
3. 현재 클래스의 메서드 분리만으로 충분하지 않은가?
4. 새로운 추상화가 실제 의존성을 줄이거나 변경을 격리하는가?
5. 특정 기술에 종속될 이유가 없는 비즈니스 로직이 기술 구현과 결합되어 있지는 않은가?
6. 새로운 구조가 코드의 이해와 유지보수를 실질적으로 개선하는가?

명확한 이점이 없다면 단순한 구조를 우선한다.

단, **외부 기술과의 경계, 비즈니스 불변식, 트랜잭션 일관성**은 단순화를 이유로 무시하지 않는다.

---

## 12. 핵심 규칙 요약

| 영역 | 기본 규칙 |
|---|---|
| 프로젝트 구조 | 도메인별 MVC 형태의 계층형 패키지 |
| 아키텍처 스타일 | 실용적인 도메인 중심 계층형 아키텍처 |
| Controller | HTTP 처리 및 Service 호출 |
| Application Service | 유스케이스 조율 및 트랜잭션 관리 |
| Domain 객체 | 상태, 행위, 비즈니스 규칙 보유 |
| Domain Service / Policy | 여러 객체에 걸친 비즈니스 규칙 담당 |
| JPA Entity | 영속성 표현과 단순 편의 기능 |
| Repository | 인터페이스와 구현체 분리 |
| Repository 반환 | 원칙적으로 Domain 객체 |
| Mapper | 객체 변환 및 데이터 재조립 |
| DTO | 필요한 경계에서만 변환 |
| 조회 | Repository가 API Response DTO에 직접 의존하지 않음 |
| Aggregate | 비즈니스 불변식 중심으로 설계 |
| 트랜잭션 | Application Service의 유스케이스 단위 |
| 도메인 간 호출 | 순환 의존성 방지, 과도한 제약 지양 |
| 외부 의존성 | DIP 적극 적용 |
| Fake 구현체 | 필요할 때만 도입 |
| 클래스 분리 | 책임 기준 |
| 메서드 분리 | 가독성과 의미 있는 작업 단위 기준 |

### 최종 설계 원칙

**비즈니스 로직은 Domain에, 유스케이스의 흐름은 Service에, 영속성과 외부 기술은 구현체에 배치한다.**

모든 계층을 무조건 분리하는 대신, 실제로 보호해야 할 비즈니스 규칙과 외부 기술의 경계를 중심으로 의존성을 관리한다.

복잡한 아키텍처를 구현하는 것이 아니라 **필요한 만큼만 추상화하면서 변경에 유연하고 테스트하기 쉬운 시스템을 만드는 것**을 목표로 한다.
