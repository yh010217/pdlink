# 매핑 파일 (`.devpbara/`) — 형식 & 위치 찾기 규칙 (공통 — Step 2/3/4)

C-30~C-33. **VS Code 확장(T2-07/08), 서버 스캐너(T3-06/07), IntelliJ 플러그인(T4-07/08)은 모두 이 문서를 기준**으로 한다.
언어가 달라(TS / Java) 코드는 공유하지 않고, 아래 예시표를 각 프로젝트 테스트로 옮긴다 (`spec-comment-format.md`와 같은 방식).

## 개요

코드 주석(`// @spec: …`, [`spec-comment-format.md`](spec-comment-format.md))과 **병행**하는 두 번째 연결 방식.
코드는 건드리지 않고, 저장소의 `.devpbara/` 폴더에 **"코드 심볼 ↔ SPEC" 매핑**을 모아 둔다 (CodeTour의 `.tours/`와 비슷, 단 순서 없음).

| 방향 | 어디서 | 하는 일 |
|---|---|---|
| 코드 → 기획서 | VS Code / IntelliJ | 매핑 파일을 읽어 선언(클래스·메서드·함수) 위에 `SPEC-n · 이름` 표시 → 클릭 → 목록 → 기획서 패널. 사이드바 트리, 연결 추가/삭제 |
| 기획서 → 코드 | 서버(GitLab 스캔) + 웹 | 스캔 때 매핑 파일도 읽어 `spec_links`에 저장 → 웹 핀 패널 "연결된 코드"에 표시 (끊어진 연결은 ⚠) |

IDE는 서버 변경 없이 로컬 파일만으로 동작한다 (스펙 이름은 기존 `GET /api/specs/{id}`).

후속 [주석 파일 인덱스](spec-comment-index-format.md)의 `comment-index.json`은 이 심볼 매핑과 별개다.
여기의 언어별 `links[]` 형식과 동일 심볼에 여러 SPEC을 연결하는 규칙은 유지한다.

## 파일 위치·이름 (= 언어 선택)

- 저장소(워크스페이스) **루트의 `.devpbara/` 바로 아래** — 하위 폴더는 보지 않는다
- 이름: **`{언어}.json`** 또는 **`{언어}.{아무이름}.json`** (나눠 두고 싶을 때 — 머지 충돌 줄이기)
- **쓰는 언어의 파일만 만든다** = 언어 선택. 파일 이름의 언어가 그 안의 심볼 표기와 허용 확장자를 정한다
- 위 규칙에 안 맞는 파일(README 등)은 무시

| 언어 | 파일 예 | `file`에 허용되는 확장자 |
|---|---|---|
| `java` | `java.json`, `java.order.json` | `.java` |
| `js` | `js.json` | `.js` `.jsx` `.mjs` `.cjs` |
| `ts` | `ts.json`, `ts.admin.json` | `.ts` `.tsx` `.mts` `.cts` |
| `python` | `python.json` | `.py` |

```
<repo>/
└── .devpbara/
    ├── java.json
    ├── java.payment.json
    └── ts.json
```

## 형식

```json
{
  "version": 1,
  "links": [
    {
      "spec": "SPEC-104",
      "file": "src/main/java/com/shop/order/OrderService.java",
      "symbol": "OrderService#applyCoupon(Order, Coupon)",
      "note": "쿠폰 중복 적용 제한"
    }
  ]
}
```

| 필드 | 필수 | 설명 |
|---|---|---|
| `version` | - | `1` (없으면 1). 모르는 버전이면 파일 전체 무시 + 오류 |
| `links[].spec` | ✅ | `SPEC-\d+` |
| `links[].file` | ✅ | 저장소 루트 기준 상대 경로, 구분자 `/`, 대소문자 그대로 |
| `links[].symbol` | - | 아래 언어별 표기. **생략하면 파일 단위 연결 (1번 줄)** |
| `links[].note` | - | 개발자 메모 (목록·웹에 표시) |

- 같은 심볼에 SPEC 여러 개 → 항목 여러 개. 같은 `(spec, file, symbol)`은 하나로 본다
- 항목 하나가 잘못되면(필수 누락·형식 오류) 그 항목만 `INVALID`, JSON이 깨지면 파일 전체 오류
- 인코딩 UTF-8
- **도구가 파일을 쓸 때**: 2칸 들여쓰기, `links`를 `file` → `symbol` → `spec` 순 정렬, 끝 줄바꿈, 모르는 필드는 보존 (diff·머지 충돌 최소화)

### 같은 메서드에 여러 SPEC 연결

`links`에 같은 `file`·`symbol`과 서로 다른 `spec`을 등록한다. 우클릭 연결 추가를 같은 선언에서 다른 SPEC ID로 반복해도 된다.

```json
{
  "version": 1,
  "links": [
    { "file": "src/OrderService.java", "symbol": "OrderService#checkout", "spec": "SPEC-104" },
    { "file": "src/OrderService.java", "symbol": "OrderService#checkout", "spec": "SPEC-205" }
  ]
}
```

현재 두 IDE는 선언 위에 `SPEC-104 · 이름 외 1` 형태로 표시하고 클릭하면 연결 목록을 제공한다.
**메서드명 호버에서 매핑된 SPEC 전체를 보여주는 기능은 아직 없다.** 현재 호버는 `@spec` 주석 위치를 대상으로 한다.

## 심볼 표기

### Java
| 대상 | 표기 | 예 |
|---|---|---|
| 타입 (class·interface·enum·record·@interface) | `Type`, 중첩은 `Outer.Inner` | `OrderService.Policy` |
| 메서드 | `Type#name` / 오버로드면 `Type#name(파라미터 타입, …)` | `OrderService#cancel`, `OrderService#applyCoupon(Order, Coupon)` |
| 생성자 | `Type#Type` / 여러 개면 `Type#Type(…)` | `OrderService#OrderService(int)` |
| 필드·상수 | `Type#NAME` | `OrderService#MAX_COUPON_COUNT` |
| enum 상수 | `Type#CONSTANT` | `OrderService.Kind#A` |

- 패키지는 쓰지 않는다 (`file`에 이미 있음)
- **괄호 생략 `Type#name`** → 그 이름의 필드·메서드(생성자)를 모두 후보로: 1개면 그것, 여러 개면 `AMBIGUOUS`
- **도구가 쓸 때는 괄호 생략이 우선** — 생략해서 후보가 1개면 생략, 아니면(오버로드, 같은 이름 필드) 괄호까지. 파라미터만 바뀌어서는 연결이 끊어지지 않게 (J-L-07)
- 괄호를 쓴 `Type#name(…)`은 메서드·생성자만, 파라미터 타입까지 같아야 매칭
- **파라미터 타입 정규화**: 어노테이션·`final`·파라미터 이름·제네릭 `<…>` 제거, 패키지/바깥 타입 한정자 제거(마지막 `.` 뒤만), 배열 `[]`·가변인자 `...` 유지, 공백 제거 후 `, `로 연결
  - `@NonNull final java.util.Map<String, List<Long>> m` → `Map` · `String args[]` → `String[]` · `int... xs` → `int...`
  - 매칭할 때 `symbol` 쪽 파라미터도 같은 방식으로 정규화 (`List<Coupon>`이라고 써도 됨)
- 필드는 선언문의 **첫 번째 이름만** (`int a = 1, b = 2;` → `a`). 지역 변수·지역/익명 클래스·람다·enum 상수 본문 안은 대상 아님
- 메서드 안의 특정 블록·줄은 매핑으로 가리키지 않는다 → `@spec` 주석 사용 (C-30 병행)

### JS / TS (같은 규칙, 허용 확장자만 다름)
| 대상 | 표기 | 예 |
|---|---|---|
| 최상위 함수 | `name` | `applyCoupon` |
| 최상위 변수 (`const`·`let`·`var` — 화살표 함수 포함) | `name` | `useCoupon` |
| 최상위 클래스 / (TS) `interface`·`type`·`enum` | `Name` | `OrderService` |
| 클래스 멤버 (메서드·getter/setter·속성·`constructor`) | `Class.member` | `OrderService.apply` |
| `export default` 이름 없는 함수·클래스 | `default` | |

- 시그니처는 쓰지 않는다. 같은 이름이 여러 번이면(TS 오버로드, getter/setter) **첫 번째**
- 중첩 함수, 객체 리터럴 메서드, interface 멤버, 구조 분해 변수(`const { a } = …`)는 대상 아님

### Python
| 대상 | 표기 | 예 |
|---|---|---|
| 모듈 수준 함수 (`def`·`async def`) | `name` | `apply_coupon` |
| 모듈 수준 변수·상수 | `NAME` | `MAX_COUPON_COUNT` |
| 클래스 (중첩 포함) | `Name`, `Outer.Inner` | `OrderService.Policy` |
| 메서드 | `Class.method` | `OrderService.Policy.allows` |
| 클래스 변수 | `Class.NAME` | `OrderService.limit` |

- 변수는 줄 시작의 `NAME = …` / `NAME: 타입 = …` / `NAME: 타입` 만 (튜플 대입 `a, b = …`, `+=`, `==`, `self.x = …` 제외, 파이썬 키워드(`else` `try` `finally` 등)는 이름 아님)
- `if`·`try`·`with` 등 블록 안은 바깥 범위로 본다 (`if TYPE_CHECKING:` 아래 정의도 모듈 수준)
- 같은 이름이 여러 번이면 **첫 번째**. 함수 안에 정의된 것(부모 중 `def`가 있으면)은 대상 아님

## 위치 찾기 규칙

**IDE 언어 기능(PSI·Language Server)을 쓰지 않고 텍스트 규칙으로** 찾는다 — 서버·VS Code·모든 JetBrains IDE(C-26)에서 결과가 같아야 하기 때문 (JS/Python PSI는 IDE마다 없고, VS Code 심볼은 설치된 언어 확장에 따라 다름).

1. **주석·문자열을 공백으로 지운다** (줄 구조 유지)
   - Java: `//`, `/* */`, `"…"`, `'…'`, 텍스트 블록 `"""…"""`
   - JS/TS: `//`, `/* */`, `'…'`, `"…"`, 템플릿 `` `…` `` (`${}` 포함 통째로)
   - Python: `#`, `'…'`, `"…"`, `'''…'''`, `"""…"""`
   - 한 줄 문자열(`'`, `"`)은 줄 끝에서 닫힌 것으로 본다 (짝이 안 맞아도 피해가 그 줄에서 끝나게)
2. **범위 추적**
   - Java·JS/TS: 중괄호 `{}`. 타입(클래스) 선언 뒤의 `{`는 "타입 범위", 나머지는 "블록"
   - Python: 들여쓰기. 내용 있는 줄마다 들여쓰기가 같거나 깊은 `class`/`def` 범위를 닫고, 남은 가장 안쪽 `class`/`def`가 부모 (괄호가 열린 채 이어지는 줄은 제외)
3. **선언 인식** — 위 "대상"만, 그리고 정해진 위치에서만
   - Java: 타입은 최상위 또는 타입 범위 바로 안. 메서드·생성자는 타입 범위 바로 안에서 `[수식어] [<T>] 반환타입 name(…) [throws …] {` 또는 `;` 형태 (생성자는 반환타입 없이 `Type(`). 앞이 `=` `.` `(` `,` `@` `new` `return` 이면 선언 아님 (호출·초기화·어노테이션)
     - 필드: 타입 범위 바로 안, **괄호 `()` 밖**에서 `[수식어] 타입 NAME` 다음이 `=` `;` `,` `[` (앞 토큰이 타입 — 이름·`>`·`]`. 메서드 파라미터·어노테이션 인자는 괄호 안이라 제외)
     - enum 상수: enum 범위 바로 안, 첫 `;` 전까지 본문 시작·`,` 뒤의 이름 (`A`, `A(1)`, `A(1) { … }`)
   - JS/TS: 함수·변수·클래스는 최상위(깊이 0)만. 클래스 멤버는 클래스 범위 바로 안에서 **멤버 시작 위치**(클래스 본문 시작, `;`·`}` 뒤, 줄 시작)의 첫 이름 — 수식어(`public` `private` `protected` `static` `readonly` `abstract` `override` `declare` `async` `get` `set` `accessor` `*` 데코레이터)는 건너뛰되, 다음 글자(공백 제외)가 `(` `=` `:` `;` `?` `!` `<`이면 그 자체가 이름. 이름 다음 글자도 이 중 하나이거나 줄 끝이어야 멤버
   - Python: 줄 시작(들여쓰기 뒤)의 `class Name`, `def name`, `async def name`, 변수 `NAME =` / `NAME:` (부모가 없거나 `class`일 때만)
4. **줄 번호** = 선언 이름이 있는 줄 (1-base). 어노테이션·데코레이터 줄이 아님

### 결과 상태
| 상태 | 뜻 |
|---|---|
| `OK` | 찾음 (줄 번호 있음) |
| `FILE_NOT_FOUND` | 파일 없음 |
| `SYMBOL_NOT_FOUND` | 파일은 있는데 심볼 없음 — 이름·시그니처 변경, 삭제 |
| `AMBIGUOUS` | Java 괄호 생략인데 후보가 여러 개 (오버로드가 새로 생김 등) |
| `LANGUAGE_MISMATCH` | 매핑 파일 언어와 `file` 확장자가 다름 |
| `INVALID` | 항목 형식 오류 |

SPEC 존재 여부는 별도 (IDE는 조회 결과로, 서버는 DB로 표시).

### 알려진 한계 (단순성 우선)
- JS 정규식 리터럴 안의 중괄호·따옴표, JSX 텍스트의 홑따옴표(`Don't`)는 범위 추적을 어긋나게 할 수 있음
- JS/TS 클래스 속성 초기값이 여러 줄로 이어지면, 다음 줄 첫 이름을 멤버로 오인할 수 있음
- 이름·시그니처를 바꾸면 연결이 끊어진다 → MVP는 **감지만**(IDE 경고, 웹 ⚠). 자동 갱신(IntelliJ Java 리팩터링 이벤트)·AI skill 일괄 수정은 이후

## 예시표 (테스트 벡터)

각 구현은 ① 샘플의 **선언 목록**(심볼, 줄)이 아래와 정확히 같고 ② **찾기 결과**가 같아야 한다.

### Java — `OrderService.java`
```java
package com.shop.order;

import java.util.List;

/** 주문 서비스 { */
public class OrderService {
    private static final String MSG = "void fake() {";
    private final int limit = compute(3);

    public OrderService(int limit) {
        this.limit = limit;
    }

    @Transactional(readOnly = true)
    public Order applyCoupon(Order order, final Coupon coupon) {
        if (order == null) { return null; }
        return order;
    }

    public Order applyCoupon(Order order, @NonNull List<Coupon> coupons) throws IOException {
        return order;
    }

    private static <T> Map<String, List<T>> group(java.util.List<T> items, int... sizes) {
        return null;
    }

    interface Policy {
        boolean allows(Order order);
    }

    enum Kind {
        A(1) { int size() { return 1; } },
        B(2);
        Kind(int v) {}
    }

    void run() {
        Runnable r = new Runnable() { public void run() {} };
        class Local {}
    }
}
```

선언 목록:
| 심볼 | 줄 |
|---|---|
| `OrderService` | 6 |
| `OrderService#MSG` | 7 |
| `OrderService#limit` | 8 |
| `OrderService#OrderService(int)` | 10 |
| `OrderService#applyCoupon(Order, Coupon)` | 15 |
| `OrderService#applyCoupon(Order, List)` | 20 |
| `OrderService#group(List, int...)` | 24 |
| `OrderService.Policy` | 28 |
| `OrderService.Policy#allows(Order)` | 29 |
| `OrderService.Kind` | 32 |
| `OrderService.Kind#A` | 33 |
| `OrderService.Kind#B` | 34 |
| `OrderService.Kind#Kind(int)` | 35 |
| `OrderService#run()` | 38 |

(목록의 메서드는 항상 괄호까지 쓴 정식 표기. 도구가 매핑 파일에 쓸 때는 괄호 생략 우선)

도구가 쓸 표기 (괄호 생략 우선):
| 선언 | 매핑 파일에 쓰는 `symbol` |
|---|---|
| 15줄 `applyCoupon` | `OrderService#applyCoupon(Order, Coupon)` (오버로드라 괄호) |
| 24줄 `group` | `OrderService#group` |
| 10줄 생성자 | `OrderService#OrderService` |
| 8줄 필드 | `OrderService#limit` |

찾기:
| `symbol` | 결과 |
|---|---|
| `OrderService#applyCoupon(Order, Coupon)` | 15 |
| `OrderService#applyCoupon(Order,List<Coupon>)` | 20 (공백·제네릭 무시) |
| `OrderService#applyCoupon` | `AMBIGUOUS` |
| `OrderService#group` | 24 |
| `OrderService#group(List)` | `SYMBOL_NOT_FOUND` (괄호를 쓰면 파라미터까지 비교) |
| `OrderService#OrderService` | 10 |
| `OrderService#limit` | 8 (필드 — 생성자 파라미터 `limit`은 괄호 안이라 아님) |
| `OrderService#MSG` | 7 |
| `OrderService.Kind#B` | 34 |
| `OrderService.Kind#size()` | `SYMBOL_NOT_FOUND` (enum 상수 본문) |
| `OrderService#compute(int)` | `SYMBOL_NOT_FOUND` (호출) |
| `OrderService#fake()` | `SYMBOL_NOT_FOUND` (문자열) |
| `Policy` | `SYMBOL_NOT_FOUND` (중첩은 `OrderService.Policy`) |
| (생략) | 1 |

### TS — `order.ts` (JS도 같은 결과)
```ts
import { api } from './api';

// function fake() {}
export const MAX = 3;
const label = `class Fake { ${MAX} }`;

export function applyCoupon(order: Order): Order {
  function inner() {}
  return order;
}

export const useCoupon = async (id: string) => {
  return api.get(id);
};

export default class OrderService {
  private limit = compute(3);
  constructor(private readonly repo: Repo) {}
  static create(): OrderService { return new OrderService(repo); }
  async apply(order: Order) {
    if (order) { this.apply(order); }
    return order;
  }
  handle = () => {};
  get size() { return 1; }
  set size(v: number) {}
}

export interface Coupon { id: string }
export type Id = string;
function overload(a: string): void;
function overload(a: number): void;
function overload(a: unknown) {}
```

선언 목록:
| 심볼 | 줄 |
|---|---|
| `MAX` | 4 |
| `label` | 5 |
| `applyCoupon` | 7 |
| `useCoupon` | 12 |
| `OrderService` | 16 |
| `OrderService.limit` | 17 |
| `OrderService.constructor` | 18 |
| `OrderService.create` | 19 |
| `OrderService.apply` | 20 |
| `OrderService.handle` | 24 |
| `OrderService.size` | 25 |
| `OrderService.size` | 26 |
| `Coupon` | 29 |
| `Id` | 30 |
| `overload` | 31 |
| `overload` | 32 |
| `overload` | 33 |

찾기:
| `symbol` | 결과 |
|---|---|
| `OrderService.size` | 25 (첫 번째) |
| `overload` | 31 (첫 번째) |
| `inner` | `SYMBOL_NOT_FOUND` (중첩 함수) |
| `fake` | `SYMBOL_NOT_FOUND` (주석) |
| `Fake` | `SYMBOL_NOT_FOUND` (템플릿 문자열) |
| `OrderService.compute` | `SYMBOL_NOT_FOUND` (초기값 안 호출) |
| `Coupon.id` | `SYMBOL_NOT_FOUND` (interface 멤버) |

### Python — `order.py`
```python
import os
from typing import TYPE_CHECKING

# def fake(): pass
DOC = """
def fake2():
"""
MAX_COUPON_COUNT: int = 3
a, b = 1, 2

def apply_coupon(order):
    def inner():
        pass
    total = 0
    return order

if TYPE_CHECKING:
    Alias = dict

async def fetch(id):
    return id

class OrderService:
    limit = 3

    def __init__(self):
        self.count = 0

    @staticmethod
    def create():
        return OrderService()

    class Policy:
        def allows(self, order):
            return True

def apply_coupon(order, coupon):
    return order
```

선언 목록:
| 심볼 | 줄 |
|---|---|
| `DOC` | 5 |
| `MAX_COUPON_COUNT` | 8 |
| `apply_coupon` | 11 |
| `Alias` | 18 |
| `fetch` | 20 |
| `OrderService` | 23 |
| `OrderService.limit` | 24 |
| `OrderService.__init__` | 26 |
| `OrderService.create` | 30 |
| `OrderService.Policy` | 33 |
| `OrderService.Policy.allows` | 34 |
| `apply_coupon` | 37 |

찾기:
| `symbol` | 결과 |
|---|---|
| `apply_coupon` | 11 (첫 번째) |
| `OrderService.create` | 30 (데코레이터 줄 아님) |
| `MAX_COUPON_COUNT` | 8 |
| `Alias` | 18 (`if` 블록 안은 모듈 수준) |
| `OrderService.limit` | 24 |
| `inner` / `total` | `SYMBOL_NOT_FOUND` (함수 안) |
| `a` | `SYMBOL_NOT_FOUND` (튜플 대입) |
| `OrderService.count` | `SYMBOL_NOT_FOUND` (`self.` 속성) |
| `fake` / `fake2` | `SYMBOL_NOT_FOUND` (주석 / 문자열) |

### 매핑 파일 단위
| 경우 | 결과 |
|---|---|
| `java.json`에 `"file": "src/app.ts"` | `LANGUAGE_MISMATCH` |
| `"spec": "spec-1"` 또는 `file` 누락 | 그 항목만 `INVALID` |
| `.devpbara/notes.md`, `.devpbara/kotlin.json`, `.devpbara/sub/java.json` | 무시 |
| `.devpbara/java.json` 이 JSON 문법 오류 | 파일 전체 오류 (다른 매핑 파일은 정상 처리) |

## 바꿀 때
형식·표기·규칙을 바꾸면 **이 문서를 먼저 갱신**하고 VS Code(`vscode-extension`), 서버(`web/server` gitlab 스캔), IntelliJ(`intellij-plugin`)를 함께 바꾼다.
