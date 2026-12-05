# DESIGN.md — 뎁피바라 디자인 시스템

> 개발자와 기획자가 작업 현황을 공유하는 협업 서비스의 UI 디자인 규칙.
> **화이트 베이스, 절제된 인터랙션, 카피바라의 따뜻한 브랜드 감성**을 지향한다.

## 1. 디자인 원칙

1. **흰색이 기본이다.** 페이지, 헤더, 사이드바, 카드의 기본 배경은 `#FFFFFF`이다.
2. **색보다 구조로 구분한다.** 여백, 정렬, 타이포그래피, 얇은 경계선을 먼저 사용한다.
3. **버튼은 기본적으로 채우지 않는다.** Ghost 버튼을 우선하며, 구분이 필요한 경우 Outline을 사용한다.
4. **채워진 버튼은 예외다.** 정말 강조할 대표 액션에만 허용하며, 채운다면 Capy Brown을 우선 검토한다. `+ 새 작업`도 기본은 Ghost/Outline이다.
5. **하늘색은 선택과 인터랙션을 표현한다.** 활성 메뉴, 선택된 탭, 포커스 등에 활용한다. 일반 CTA를 파란색으로 채우지 않는다.
6. **브랜드의 귀여움은 로고와 작은 디테일에 둔다.** 실제 업무 화면은 읽기 쉽고 차분해야 한다.
7. **색상은 상태의 의미를 대신하지 않는다.** 상태는 텍스트/아이콘도 함께 제공한다.

## 2. 색상 토큰

### 기본 및 텍스트

| 토큰 | HEX | 용도 |
| --- | --- | --- |
| `--color-background` | `#FFFFFF` | 페이지·헤더·사이드바 기본 배경 |
| `--color-surface` | `#FFFFFF` | 카드·패널·모달 |
| `--color-hover` | `#F3F8FA` | 일반 버튼·행·메뉴 호버 |
| `--color-border` | `#E5E9EB` | 카드·분리선·입력 경계 |
| `--color-text` | `#30383D` | 본문·제목 |
| `--color-text-muted` | `#758087` | 보조 문구·메타데이터 |
| `--color-disabled-bg` | `#F5F6F7` | 비활성 배경 |
| `--color-disabled-text` | `#A5AEB3` | 비활성 텍스트 |

### 브랜드 및 인터랙션

| 토큰 | HEX | 용도 |
| --- | --- | --- |
| `--color-brand-sky` | `#A2D9EE` | 로고·장식·일부 브랜드 포인트 |
| `--color-selected-bg` | `#E6F5FB` | 선택된 메뉴·탭·필터 배경 |
| `--color-interactive` | `#317F9D` | 선택 상태 글자/아이콘, 링크, 포커스 |
| `--color-interactive-hover` | `#256B86` | 링크 등 인터랙션 호버 |
| `--color-capy-brown` | `#D59859` | 캐릭터 및 주요 CTA의 선택적 채움 |
| `--color-capy-brown-hover` | `#C48648` | 브라운 채움 버튼 호버 |
| `--color-dark-brown` | `#70451F` | 밝은 브라운 위 텍스트·브랜드 강조 |
| `--color-blush-pink` | `#FAA5CF` | 매우 제한적인 장식 |

### 의미 기반 상태 색상

| 상태 | 텍스트 | 연한 배경(필요한 경우) |
| --- | --- | --- |
| 진행 중 / 정보 | `#317F9D` | `#E6F5FB` |
| 완료 / 성공 | `#287D67` | `#E5F6EF` |
| 검토 대기 / 경고 | `#926023` | `#FFF3E4` |
| 오류 / 위험 | `#BD5360` | `#FCEBED` |

> 상태별 배경 채움도 필수는 아니다. 표·리스트에서는 아이콘과 텍스트만 사용하는 것을 우선한다.

## 3. 컴포넌트 규칙

### 버튼

| 유형 | 기본 상태 | Hover | 사용 상황 |
| --- | --- | --- | --- |
| Ghost (기본) | 투명 배경, `#30383D` 텍스트 | `#F3F8FA` 배경 | 일반 액션, 툴바, `+ 새 작업` |
| Outline | 흰색 배경, `#E5E9EB` 테두리 | `#F3F8FA` 배경 | 경계가 필요한 보조 액션 |
| Filled Brown (예외) | `#D59859` 배경, `#30383D` 텍스트 | `#C48648` 배경 | 화면의 대표 행동을 특별히 강조해야 할 때 |
| Destructive | 기본은 투명/Outline, 위험 색상 텍스트 | 연한 위험 배경 | 삭제 등 위험 액션. 확인 단계에서만 더 강하게 강조 가능 |
| Disabled | `#F5F6F7` 배경 또는 투명, `#A5AEB3` 텍스트 | 없음 | 실행 불가 |

- 버튼을 중요하다는 이유만으로 **무조건 채우지 않는다**.
- `+ 새 작업`, `저장`, `추가`도 맥락에 따라 Ghost 또는 Outline이 기본이다.
- Filled Brown은 한 화면에서 남발하지 않는다. 기본적으로 한 영역에 대표 액션 하나 이하를 목표로 한다.
- **파란색으로 채워진 Primary 버튼을 기본 컴포넌트로 두지 않는다.** 파랑은 주로 선택/활성 표현에 쓴다.
- 아이콘만 있는 버튼은 접근 가능한 이름(`aria-label`)을 제공한다.

### 헤더·사이드바·내비게이션

- 배경은 흰색. 구분은 연한 하단/우측 경계선으로 처리한다.
- 선택된 메뉴는 `#E6F5FB` 배경 + `#317F9D` 글자/아이콘을 기본으로 한다.
- 메뉴 Hover는 `#F3F8FA`. 비선택 메뉴에 강한 색상 배경을 쓰지 않는다.
- 선택 상태는 색상뿐 아니라 적절한 글자 두께, 표시자 등으로도 구분할 수 있다.
- 헤더 전체를 브랜드 하늘색으로 채우지 않는다.

### 카드·리스트·테이블

- 기본 흰색 배경, 필요한 곳에만 `#E5E9EB` 경계선을 넣는다.
- 그림자보다 여백과 경계선을 먼저 사용한다.
- 호버 가능한 행은 `#F3F8FA`를 사용하되, 단순 정보 행은 불필요한 호버 효과를 넣지 않는다.
- 상태 칩은 남발하지 않고 텍스트/아이콘을 우선 검토한다.

### 입력·폼

- 기본은 흰색 배경 + 연한 경계선, 본문 색상은 `#30383D`.
- 포커스는 `#317F9D` 계열 테두리 또는 포커스 링으로 표시한다.
- 오류는 `#BD5360`으로 표시하되 구체적인 오류 문구를 함께 제공한다.
- Placeholder는 보조 설명으로만 사용하고, 필수 입력의 레이블을 대체하지 않는다.

### 링크·텍스트

- 제목과 본문은 `#30383D`, 보조 정보는 `#758087`.
- 링크에는 `#317F9D`를 사용하며 Hover 시 밑줄 등 명확한 피드백을 제공한다.
- 큰 영역의 브라운/핑크 배경은 피한다.

## 4. 레이아웃 및 시각적 일관성

- 콘텐츠 밀도가 높은 협업 도구를 전제로 하며 정보의 스캔 가능성을 우선한다.
- 정렬, 타이포그래피 계층, 적절한 여백으로 화면의 중요도를 표현한다.
- 둥근 모서리는 부드럽게 쓰되 과하게 캡슐형으로 만들지 않는다. 권장 시작값: 작은 컨트롤 `6px`, 카드 `8–12px`.
- 그림자, 그라데이션, 장식용 컬러 면적은 최소화한다.
- 사용자 조작에는 Hover / Focus / Active / Disabled의 일관된 피드백을 제공한다.
- 작은 텍스트와 비활성 텍스트의 명도 대비를 실제 화면에서 확인한다. WCAG AA를 목표로 일반 텍스트 4.5:1, 큰 텍스트 3:1 이상을 확보한다.

## 5. CSS 변수 예시

> 실제 구현은 `web/client/src/app/tokens.css` (§7 참고). 아래 이름은 그대로 쓰인다.

```css
:root {
  --color-background: #FFFFFF;
  --color-surface: #FFFFFF;
  --color-hover: #F3F8FA;
  --color-border: #E5E9EB;
  --color-text: #30383D;
  --color-text-muted: #758087;
  --color-disabled-bg: #F5F6F7;
  --color-disabled-text: #A5AEB3;

  --color-brand-sky: #A2D9EE;
  --color-selected-bg: #E6F5FB;
  --color-interactive: #317F9D;
  --color-interactive-hover: #256B86;
  --color-capy-brown: #D59859;
  --color-capy-brown-hover: #C48648;
  --color-dark-brown: #70451F;
  --color-blush-pink: #FAA5CF;

  --color-success: #287D67;
  --color-success-bg: #E5F6EF;
  --color-warning: #926023;
  --color-warning-bg: #FFF3E4;
  --color-danger: #BD5360;
  --color-danger-bg: #FCEBED;
}
```

## 6. 구현 전 체크리스트

- [ ] 페이지·헤더·사이드바가 기본적으로 흰색인가?
- [ ] 버튼을 불필요하게 채우지 않았는가?
- [ ] 중요한 버튼을 채워야 한다면 Capy Brown을 우선 검토했는가?
- [ ] 선택 상태는 연한 하늘색 배경과 진한 블루 계열로 구분되는가?
- [ ] 색상이 없는 상태에서도 텍스트·여백·경계로 구조를 이해할 수 있는가?
- [ ] 상태에 색상뿐 아니라 텍스트·아이콘이 함께 있는가?
- [ ] Hover·Focus·Disabled·오류 상태가 표현되는가?
- [ ] 텍스트 및 주요 인터랙션의 대비를 검증했는가?

## 7. 구현 (web/client)

### 파일

| 파일 | 내용 |
| --- | --- |
| `web/client/src/app/tokens.css` | 모든 디자인 토큰 (CSS 변수: 색상·타이포·모션·그림자·레이어). 값을 바꿀 땐 여기만 |
| `web/client/src/app/index.css` | `tokens.css`와 `styles/` 하위 모듈(`base`, `components`, `layout`, `documents`, `viewer`, `spaces`, `admin`, `embed`) 엔트리 |
| `web/client/src/shared/ui/` | 공용 프리미티브(`Button`, `IconButton`, `SwapIcon`, `SearchField`, `Modal`, `ConfirmDialog`, `PromptDialog`, `DropdownMenu`, `EmptyState`, `LoadingState`, `StatusBadge`, `FormError`, `Toaster`, `icons`) |

### 토큰 3단 구조

| 단 | 접두사 | 예 | 쓰는 곳 |
| --- | --- | --- | --- |
| 1. 팔레트 | `--palette-*` | `--palette-sky-700` | 의미 토큰 정의에만. 화면 CSS에서 직접 쓰지 않는다 |
| 2. 의미 | `--color-*` | `--color-interactive`, `--color-danger-bg` | 일반 스타일. §2 표의 이름 그대로. 다크 테마는 이 단만 덮어쓴다 |
| 3. 컴포넌트 | `--btn-*`, `--sidebar-*`, `--tooltip-*`, `--doc-*`, `--pin-*`, `--viewer-*`, `--input-*` | `--btn-brand-bg`, `--sidebar-item-active-bg`, `--pin-color` | 특정 부품. 부품 색만 바꿀 때 |

공통 스케일도 토큰으로 둔다: 글꼴 `--font-sans/mono`, 글자 `--text-xs(12)/sm(13)/base(15)/md(16)/lg(18)/xl(22)/2xl(24)/3xl(28)`, 굵기 `--weight-*`, 반경 `--radius-xs(4)/sm(6)/md(8)/lg(12)/pill`, 그림자 `--shadow-sm/overlay`, 레이어 `--z-*`, 치수 `--sidebar-width(232)`, `--sidebar-collapsed-width(72)`, `--page-padding-x/y`, `--toc-width`, `--side-panel-width`, `--sheet-max-width`.

본문은 `--text-base`(15px), 카드 제목은 `--text-lg`(18px), 목록 화면 제목은 `--text-3xl`(28px). 크기를 조정할 때는 화면별 숫자를 추가하기보다 `tokens.css`의 공통 스케일을 수정한다.

### §2 외에 추가한 의미 토큰

| 토큰 | 값 | 이유 |
| --- | --- | --- |
| `--color-muted-bg` | `#F5F6F7` | 이미지 자리·ID 배지 등 중립 바탕 (비활성 의미와 분리) |
| `--color-info` / `--color-info-bg` | `#317F9D` / `#E6F5FB` | §2 상태표 "진행 중/정보"에 이름 부여 |
| `--color-link` / `--color-link-hover` | interactive 별칭 | 링크 전용 이름 |
| `--color-focus-ring` | interactive 32% | 입력·검색칸 포커스 링 |
| `--color-capy-brown-soft` / `--color-capy-brown-soft-hover` | Capy Brown 14% / 24% + surface | 카드 안 코드 확인 버튼의 연한 배경. `color-mix`로 브랜드색·테마 변경을 따라감 |
| `--color-backdrop` | text 40% | 모달 뒤 배경 |
| `--color-inverse-bg` / `--color-inverse-text` | `#30383D` / 흰색 | 토스트, 페이지 번호 표시 같은 작은 어두운 면 |

### 버튼 클래스 (§3 버튼 표)

| 클래스 | 유형 | 현재 사용처 |
| --- | --- | --- |
| `.btn` | Outline (기본) | 새 문서·취소·복사 등 경계가 필요한 액션 |
| `.btn--ghost` | Ghost | 툴바 등 경계가 필요 없는 보조 액션 |
| `.btn--text` | 테두리·채움 없는 파란 텍스트, 16px·600 | 뷰어 헤더의 페이지 추가·핀 추가 (`--color-interactive`, 호버 `--color-interactive-hover`) |
| `.btn--brand` | Filled Brown | 영역의 대표 행동 하나: 로그인·가입·업로드·핀 저장(생성/수정 창) |
| `.btn--selected` | 켜진 토글 (선택 = 하늘색) | 업로드 패널 열림 등. 뷰어 핀 추가는 텍스트 액션 + 밑줄로 켜짐 표시 |
| `.btn--danger` | Destructive | 삭제 |
| `.btn--small` | 크기 | 목록·카드 안 작은 버튼 |
| `.icon-btn` | 아이콘 전용 Ghost, 32px | 일반 아이콘 버튼 (`aria-label` 필수) |
| `.icon-btn--lg` | 36px (아이콘 20px) | 패널 접기·펼치기: 앱 사이드바, 뷰어 목차, 핀 목록 |

패널 접기 규칙: 앱 사이드바는 펼치면 로고 옆 `panel-left-close`, 접으면 로고 대신 `panel-left-open` 버튼. 뷰어는 헤더 왼쪽 `files`와 핀 추가 오른쪽 `pin` 토글만 사용하며 패널 안 별도 접기 버튼·페이지 위 떠 있는 펼치기 버튼은 두지 않는다. 열려 있는 패널의 토글은 `.icon-btn--active`와 `aria-expanded`/`aria-pressed`로 표시한다. 뷰어 토글은 선택색 일반 원칙의 예외로 **배경 채움 없이 아이콘·1px 테두리만 Capy Brown**(`--viewer-toggle-active`)을 사용하며, 호버 중에도 유지한다.
| `.action-list` + `.action-btn` | 세로 액션 목록 (가로로 꽉 찬 Outline, 아이콘 + 글자 + 오른쪽 보조 정보 `.action-hint`). 펼침 하위는 `.action-sub`(들여쓰기 + 왼쪽 선) | 선택한 핀의 복사·수정, 핀 발급 창 (C-38) |

비활성은 `disabled` 속성 또는 `.btn--disabled` → `--color-disabled-bg` / `--color-disabled-text`.

### 그 외 적용

- 선택 상태: 탭·분할 버튼·핀 카드·목차 썸네일·뷰어 패널 토글 = `--color-selected-bg` + `--color-interactive`
- 링크: 본문 링크는 `.link` (interactive + 호버 밑줄)
- 핀(기획서 위 영역 박스): 기본 `3px` 연한 갈색 점선 + 내부 투명, 선택 시 `3px` 푸른색 점선 + 내부 투명 + 은은한 외곽 글로우 링(`pin-active-glow`) + 원형 리사이즈 핸들. 선택·패널 전환 시 내부에 잠깐 푸른 쉬머(`pin-sheen`)가 스친 뒤 다시 투명해지며 외곽 확산 링(`pin-ring`)이 1회 퍼진다. 딥링크 도착 시에는 2연속 확산 링과 은은한 스포트라이트(`pin-accent--spotlight`)를 1초간 재생한다 (`prefers-reduced-motion` 존중).
- 모션: 버튼 `:active` 미세 눌림(`scale(0.975)`), 복사 버튼 컨텍스트 아이콘 전환(`SwapIcon` blur+scale), 모달·드롭다운·토스트 blur-fade 진입 애니메이션(`--ease-out`, `--ease-spring`).
- 모달·확인창·더보기 메뉴: 모두 `createPortal`로 렌더링. `Modal`은 닫기 버튼·포커스 트랩·배경 스크롤 잠금을 제공하고, 이름 변경·삭제·페이지 추가 확인은 `PromptDialog`/`ConfirmDialog`를 사용한다(`window.prompt`/`confirm` 미사용). `DropdownMenu`와 Space Ctrl 미리보기는 뷰포트 경계에 맞춰 위치를 자동 보정한다.
- 뷰어 레이아웃: 상단 풀폭 56px 헤더(좌측 목차 토글 · 문서 제목 · `DOC-n` 배지, 우측 페이지 추가 · 핀 추가 `P` · 핀 패널 토글) 아래에 3단 워크스페이스(슬림 목차 `164px` · `#F5F7F9` 스튜디오 캔버스 · 우측 마스터-디테일 인스펙터 `344px`)를 둔다. 페이지 이동 HUD(`← n / N →`)는 캔버스 하단 중앙에 띄워 시선 축을 캔버스와 일치시킨다. 좁은 화면(1100px 이하)에서는 목차·인스펙터가 오버레이 드로어로 전환된다.
- 우측 핀 인스펙터: 상단은 세그먼트 필 스위치(`이 페이지` / `전체`) + 검색 + 1클릭 전환용 컴팩트 목록, 하단은 선택한 핀의 전체 설명 · 1줄 가로 복사 바(`ID` / `링크` / `주석 ▾`) · 헤어라인 구분선 기반 메타데이터(연결된 코드 · 관련 Space · 관련 변경)로 중첩 박스 없이 정리한다.
- 타이포·아이콘: 한글/영문은 `Pretendard Variable`, 아이콘은 `lucide-react`(`1.85` 굵기)를 `web/client/src/shared/ui/icons.tsx`에서 일괄 래핑해 사용한다.
- 앱 내비게이션은 좌측 사이드바(`256px` / 접힘 `76px`): 확장 시 넉넉한 여백과 `44px` 높이의 메뉴 항목, 테두리가 있는 둥근 사각 접기 버튼, `MAIN` 섹션 라벨을 두고, 활성 메뉴는 진한 하늘색 채움 대신 은은한 펄-스카이 표면(`#F3F7FA`) + 미세 테두리 + 차분한 진한 잉크(`#1C4A61`)로 표현한다. 접힌 상태에서는 `44×44` 아이콘 타일과 툴팁을 제공한다.
- 사이드바의 **자주 쓰는 Space**는 별표 메뉴와 얇은 선으로 들여쓴 바로가기로 표시한다. 접힌 사이드바와 좁은 화면에서는 별표 메뉴로 등록 목록을 열 수 있다. Spaces 목록·상세의 등록 상태는 버튼 배경이나 테두리 없이 갈색으로 채운 별표로 표시한다.
- 웹 로고는 하늘색 원형 배경의 카피바라 SVG(`web/client/public/devpbara-logo.svg`). 사이드바, 로그인·회원가입 화면, 브라우저 탭에서 같은 파일을 사용한다.
- 문서 카드: 썸네일 영역은 `--doc-thumb-bg` 위에 첫 페이지를 종이처럼(흰 바탕 + 경계선), 카드는 `--radius-lg`, 호버 시 미세 테두리/그림자 변화. DOC 배지 옆 공개 범위는 지구본 아이콘, 수정일·이름 변경·삭제는 `⋯` 메뉴. 코드 확인은 카드 하단 안쪽 버튼(동심원 반경 `--radius-md`, 연한 Capy Brown 배경)
- 아이콘: `web/client/src/shared/ui/icons.tsx` 선 아이콘(24 그리드, 1.75 굵기, `currentColor`). 아이콘만 있는 버튼은 `aria-label`
- 다크 테마(`:root[data-theme='dark']`)는 IDE embed 전용 임시 값. 이 문서에 다크 기준이 생기면 `tokens.css` 해당 블록만 바꾼다

---

**한 줄 원칙:** 기본은 흰색, 일반 행동은 투명, 선택은 하늘색, 특별히 채운 행동은 카피바라 브라운.
