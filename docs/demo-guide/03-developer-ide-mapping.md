# Part 3. 개발자: 주석 없이 `.devpbara` 매핑으로 연결하기

> **목표:** 코드 컨벤션이나 레거시 코드 정책 때문에 **소스 파일에 `@spec` 주석을 남기기 어려운 팀**에서도, 프로젝트 루트의 `.devpbara` 매핑 파일만으로 동일하게 기획서와 코드를 연결하고 관리하는 흐름을 보여줍니다.

---

## Scene 9. `.devpbara` 폴더의 매핑 JSON 구조

![프로젝트 루트의 .devpbara/ts.json 파일에 SPEC-2와 대상 파일 및 심볼이 정의된 화면](images/10-ide-mapping-json.png)

### 화면 설명 스크립트

> "이번에는 **소스 코드에 주석을 한 줄도 추가하지 않고** 기획서와 연결하는 방법입니다.  
> 프로젝트 루트의 `.devpbara` 폴더 아래에 언어별 JSON 파일(예: `ts.json`)을 두고, `spec` ID와 대상 파일(`file`), 함수·메서드 이름(`symbol`), 간단한 메모(`note`)를 기록합니다.  
> 이 JSON 파일만 Git에 함께 올려두면 팀원 모두가 같은 연결 정보를 공유할 수 있습니다."

- **화면 포인트**
  - 소스 파일 자체는 전혀 수정되지 않으므로 코드 diff가 깨끗하게 유지됩니다.
  - 언어에 따라 `.devpbara/ts.json`, `js.json`, `java.json`, `python.json`으로 나뉘어 관리됩니다.

---

## Scene 10. 주석 없는 코드 위 `SPEC` 표시와 `DEV-P-BARA 연결` 트리

![links.ts에 @spec 주석이 없는데도 선언 위에 SPEC-2 CodeLens가 표시되고 좌측 DEV-P-BARA 연결 트리가 펼쳐진 화면](images/11-ide-mapping-tree.png)

### 화면 설명 스크립트

> "이제 실제 대상 파일인 `links.ts`를 열어 보겠습니다.  
> 코드를 보면 **`@spec` 주석이 한 줄도 없지만**, `.devpbara/ts.json` 매핑 덕분에 `specCommentTemplate` 함수 바로 위에 **`SPEC-2 · 언어별 주석 템플릿 규칙`** 표시가 자동으로 나타납니다.  
> 또한 왼쪽 탐색기 하단의 **`DEV-P-BARA 연결`** 트리에서도 `SPEC`별로 어떤 파일과 함수가 연결되어 있는지 한눈에 모아보고, 항목을 클릭해 해당 코드 줄로 바로 이동할 수 있습니다."

- **화면 포인트**
  - **에디터:** 주석 없이도 선언 위에 CodeLens가 표시됩니다.
  - **좌측 사이드바 (`DEV-P-BARA 연결`):** `SPEC-2` 아래에 `specCommentTemplate` (`links.ts`)이 정리되어 보입니다.

---

## Scene 11. 주석 없는 매핑에서도 기획서 패널 바로 열기

![주석 없는 links.ts의 SPEC-2 매핑을 통해 오른쪽 패널에 기획서 2페이지 SPEC-2 영역이 강조되어 열린 화면](images/12-ide-mapping-panel.png)

### 화면 설명 스크립트

> "함수 위에 표시된 **`SPEC-2 · 언어별 주석 템플릿 규칙`**을 클릭해 **패널에서 보기**를 누르면, 주석 방식과 똑같이 오른쪽에 기획서 패널이 열립니다.  
> 2페이지 아래쪽에 지정해 둔 **`2-2 언어별 주석 템플릿 생성 규칙`(`SPEC-2`)** 영역이 정확히 강조되어 보입니다."

- **화면 포인트**
  - 왼쪽의 **연결 트리**, 가운데의 **주석 없는 코드**, 오른쪽의 **기획서 패널**이 하나의 흐름으로 연결됩니다.

---

## Scene 12. 메서드 우클릭으로 새 매핑 바로 만들기

![links.ts에서 우클릭 컨텍스트 메뉴의 이 위치를 SPEC에 연결 항목을 선택한 화면](images/13-ide-mapping-context-menu.png)

### 화면 설명 스크립트

> "JSON 파일을 개발자가 직접 손으로 편집할 필요는 없습니다.  
> 연결하고 싶은 함수나 메서드 위에서 **우클릭 → `이 위치를 SPEC에 연결`**을 누른 뒤, 연결할 선언(`specShortUrl`)과 `SPEC` ID(`SPEC-2`), 메모만 입력하면 IDE가 자동으로 매핑을 만들어 줍니다."

- **화면 포인트**
  - 파일 전체를 연결하거나, 특정 함수·메서드 선언을 골라 정밀하게 연결할 수 있습니다.

---

## Scene 13. 매핑 JSON 자동 반영 및 코드·트리 동시 갱신

### `.devpbara/ts.json`과 연결 트리에 자동 추가

![우클릭 연결 직후 .devpbara/ts.json에 specShortUrl 항목이 추가되고 좌측 트리에도 2개 항목이 표시된 화면](images/14-ide-mapping-json-added.png)

### 주석 없는 코드의 두 선언에 모두 반영된 결과

![links.ts의 specShortUrl과 specCommentTemplate 두 함수 모두 주석 없이 SPEC-2 CodeLens가 표시된 화면](images/15-ide-mapping-multi-result.png)

### 화면 설명 스크립트

> "입력을 마치면 `.devpbara/ts.json`에 `specShortUrl` 항목이 자동으로 추가되고, 왼쪽 **`DEV-P-BARA 연결`** 트리에도 두 개의 연결이 나란히 나타납니다.  
> `links.ts`로 돌아가 보면 주석을 전혀 쓰지 않았는데도 **`specShortUrl`과 `specCommentTemplate` 두 함수 모두 위에 `SPEC-2 · 언어별 주석 템플릿 규칙` 표시**가 깔끔하게 붙어 있는 것을 확인할 수 있습니다.  
> 이처럼 팀의 코딩 스타일에 맞춰 **주석 방식**과 **주석 없는 매핑 방식**을 자유롭게 선택해 사용할 수 있습니다."

---

**다음 단계:** [Part 4. 개발자: IntelliJ 등 JetBrains IDE에서도 똑같이 사용하기 →](04-developer-jetbrains-ide.md)

[← Part 2로 돌아가기](02-developer-ide-comment.md) · [전체 목차 보기](README.md)
