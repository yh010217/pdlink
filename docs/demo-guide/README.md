# DEV-P-BARA (뎁피바라) 사용 가이드북 · 시연 스크립트

> **한 줄 요약:** 기획서의 특정 영역을 핀(`SPEC`)으로 찍어 링크 하나로 공유하고, 개발자는 VS Code·IntelliJ 등 IDE에서 코드를 보다가 바로 그 기획서 영역을 옆 화면으로 열어볼 수 있습니다.

이 문서는 처음 사용하는 팀원에게 화면 흐름 중심으로 서비스를 소개하거나, 데모 영상·라이브 시연의 스크립트로 활용할 수 있도록 **총 18컷의 실제 화면 + 설명 대본**으로 구성했습니다.

- **요약 데모 영상 (1분 40초, 1080p 자막 포함):** [devpbara-demo-guide.mp4](devpbara-demo-guide.mp4)

---

## 전체 흐름 한눈에 보기

| 파트 | 할 수 있는 일 | 주요 장면 (화면 수) | 이동 |
|---|---|---|---|
| **Part 1** | **기획서의 정확한 위치만 링크 하나로 공유** (웹) | 기획서 PDF 업로드 → 2페이지 영역 드래그 → 링크/주석 복사 → 수신자 화면 (4컷) | [01. 기획서 올리고 정확한 위치 공유하기](01-planner-web-share.md) |
| **Part 2** | **코드를 보다가 기획서를 IDE 옆에서 바로 열기** (VS Code · `@spec` 주석) | IDE 로그인 → 코드 위 `@spec` 주석 & CodeLens → 호버 미리보기 → 옆 패널에 기획서 열기 (5컷) | [02. IDE 로그인 및 `@spec` 주석으로 기획서 열기](02-developer-ide-comment.md) |
| **Part 3** | **소스 코드를 건드리지 않고 기획서와 연결하기** (VS Code · 매핑) | `.devpbara/ts.json` 구조 → 주석 없는 선언 위 `SPEC` & 연결 트리 → 패널 열기 → 우클릭 추가 및 자동 반영 (6컷) | [03. 주석 없이 `.devpbara` 매핑으로 연결하기](03-developer-ide-mapping.md) |
| **Part 4** | **IntelliJ 등 JetBrains IDE에서도 똑같이 쓰기** (IntelliJ) | Java 코드에서 기획서 패널 열기 → 메서드 우클릭 매핑 추가 → `연결` 탭에서 Java·TS 통합 탐색 (3컷) | [04. JetBrains IDE에서도 똑같이 사용하기](04-developer-jetbrains-ide.md) |

---

## 이 가이드에서 사용하는 예시 소재

웹부터 VS Code, IntelliJ까지 모든 화면이 하나의 기획서와 실제 프로젝트 코드로 이어집니다.

- **기획서:** `문서 뷰어 및 핀(SPEC) 공유 기능 기획서` (2페이지 PDF)
- **핀 1 (`SPEC-1` · `핀 공유 복사 메뉴`):** Part 1(웹 공유) → Part 2(`CopySpecButtons.tsx` `@spec` 주석) → Part 4(`SpecController#update` Java 매핑)
- **핀 2 (`SPEC-2` · `언어별 주석 템플릿 규칙`):** Part 3(`links.ts` TS 매핑) → Part 4(`SpecController#get` Java 매핑)

---

## 참고: 실전 활용법 & 향후 확장 비전

영상 시연 뒤에 팀원·관계자에게 도입 활용법과 확장 방향을 이어서 소개할 때는 아래 1페이지 자료를 참고하세요.

- [05. 실전 활용법 (개발자 체크리스트) & AI 에이전트 확장 비전](05-workflow-and-vision.md) — 개발자 주도 `SPEC` 숙제 워크플로우, GitLab 역추적, 향후 MCP/API·Skill 기반 AI 에이전트 구현 추적 비전 정리
