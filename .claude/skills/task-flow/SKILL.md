---
name: task-flow
description: pdlink의 tasks/ 문서를 따라 작업을 이어가거나 마무리 기록할 때 사용. "다음 작업", "이어서 하자", "T1-03 시작", "작업 기록해줘", "오늘 마무리", 새 task 추가/분리 요청 시 반드시 사용.
---

# task-flow

pdlink는 `tasks/` 폴더를 작업의 단일 기준(source of truth)으로 쓴다. 세션이 바뀌어도 이어갈 수 있도록 **읽기 → 작업 → 기록** 순서를 지킨다.

## 파일 구조

```
tasks/
├─ README.md          로드맵, Step별 task 표(상태), 권장 진행 순서
├─ PROGRESS.md        날짜별 작업 로그 (최신이 위)
├─ DECISIONS.md       사용자 결정: 확정(C-xx) / 미정(D-xx)
├─ JUDGMENTS.md       에이전트가 위임받아 정한 것 (J-xx-yy), task 개발 순서대로
├─ stepN/00-overview.md   Step 범위·모델·API 계약·DoD (세부 기획된 Step만)
├─ stepN/TN-xx-*.md       task 1개 = 파일 1개 (체크리스트, 완료 기준, 작업 메모)
└─ stepN-*.md             세부 기획 전 Step의 개요
```

Step ↔ 코드 폴더: 1=`web/`, 2=`vscode-extension/`, 3=`gitlab-sync/`, 4=`intellij-plugin/`

## 1. 시작 (컨텍스트 복구)

1. `tasks/README.md` → `tasks/PROGRESS.md` 최신 항목 → `tasks/DECISIONS.md` → `tasks/JUDGMENTS.md` 순서로 읽는다.
2. 대상 task 결정
   - 사용자가 지정했으면 그것.
   - 아니면 🟡 진행 중 task 우선, 없으면 README "권장 진행 순서"에서 의존이 모두 ✅인 첫 ⚪ task.
3. 대상 task 파일과 해당 Step `00-overview.md`를 읽는다.
4. **블로커 확인**: task가 미정 결정(D-xx)에 의존하면 진행 전에 사용자에게 묻는다. 임의로 결정하지 않는다. 결정이 사소하고 되돌리기 쉬우면 권장안을 제시하고 확인받는다.
   - 사용자가 "판단해서 진행"을 위임한 세부 사항은 에이전트가 정하고 **`JUDGMENTS.md` 해당 task 섹션에 기록**한다 (판단 / 이유 / 되돌리기 난이도).
5. 무엇을 할지 한두 줄로 사용자에게 알리고 시작한다.

## 2. 작업 중

- task 파일 체크리스트를 진행하는 대로 `[x]`로 바꾼다.
- 구현 중 알게 된 것(제약, 우회, 남은 TODO)은 task 파일 `## 작업 메모`에 짧게 남긴다.
- 범위 밖 작업이 생기면 현재 task에 끼워넣지 말고 새 task로 분리 제안(아래 4).
- API 계약(`GET /api/specs/{specId}` JSON)이나 주석 포맷을 바꾸면 Step 2~4 문서에도 영향 표시 — 다른 Step이 이 계약에 의존한다.
- 사용자가 결정을 내리면 즉시 `DECISIONS.md`에서 D-xx → C-xx로 옮기고 이유를 적는다.

## 3. 마무리 (기록)

작업 단위가 끝나거나 세션을 마칠 때 반드시:

1. task 파일 상태 갱신 (`- 상태:` 줄).
2. `tasks/README.md` task 표 상태 갱신 (Step 표 상태도 필요 시).
3. `tasks/PROGRESS.md` 맨 위에 오늘 날짜 항목 추가/보강:
   ```
   ## YYYY-MM-DD
   **한 일** - T1-xx: ...
   **다음 할 일** - ...
   **블로커** - D-xx ... (없으면 "없음")
   ```
   같은 날짜 항목이 있으면 그 안에 추가한다.
4. 이번 task에서 에이전트가 판단한 것이 있으면 `JUDGMENTS.md`에 추가 (task 순서 유지).
5. 커밋: 현재 사용자가 위임함(CLAUDE.md "진행 권한"). 메시지에 task ID 포함 (예: `T1-04: 핀 생성 API 및 SPEC ID 발급`).

상태 표기: ⚪ 대기 · 🟡 진행 중 · ✅ 완료 · ⛔ 블록

## 4. task 추가 / 분리

- ID 규칙: `T{step}-{두 자리 순번}`, 파일명 `T{step}-{nn}-{kebab-영문-요약}.md`. 기존 번호는 재사용하지 않는다.
- 템플릿:
  ```
  # T1-xx 제목

  - 우선순위: P0 | P1 | P2
  - 의존: T1-yy, D-zz
  - 상태: ⚪

  ## 할 일
  - [ ] ...

  ## 완료 기준
  - ...

  ## 작업 메모
  ```
- README task 표와 진행 순서에도 추가.
- 세부 기획 전 Step(개요 파일만 있는 Step)을 시작할 때는 먼저 사용자와 범위를 합의한 뒤 `stepN/00-overview.md` + task 파일들로 분리한다.

## 원칙

- 문서와 실제 상태가 어긋나지 않게 — 기록 안 하고 끝내지 않는다.
- 기록은 짧게. 코드/git으로 알 수 있는 내용은 반복하지 않는다.
