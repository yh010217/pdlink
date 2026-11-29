# Part 4. 개발자: IntelliJ 등 JetBrains IDE에서도 똑같이 사용하기

> **할 수 있는 일:** IntelliJ IDEA·WebStorm·PyCharm 등 JetBrains 계열 IDE에서도 VS Code와 동일한 매핑 파일(`.devpbara/*.json`)과 기획서 패널을 그대로 이어서 사용할 수 있습니다.

---

## Scene 14. Java 코드에서 오른쪽 기획서 패널 바로 열기

![IntelliJ IDEA에서 SpecController.java의 SPEC-2 Code Vision을 클릭해 오른쪽 DEV-P-BARA 도구 창에 2페이지 기획서 영역을 연 화면](images/16-intellij-panel.png)

### 화면 설명 스크립트

> "JetBrains 계열 IDE(IntelliJ IDEA 등)에서도 사용 흐름은 완전히 같습니다.  
> Java 코드(`SpecController.java`)의 메서드 위에 표시된 **`SPEC-2 · 언어별 주석 템플릿 규칙`**(Code Vision)을 클릭하면, 오른쪽 **`DEV-P-BARA`** 도구 창에서 **웹·VS Code와 동일한 기획서 2페이지 영역**이 바로 열립니다."

- **화면 포인트**
  - IntelliJ에 한 번 로그인해 두면 패널 안에서 별도 로그인 없이 바로 기획서 영역이 강조되어 표시됩니다.

---

## Scene 15. 메서드 우클릭으로 주석 없는 매핑 추가

![IntelliJ IDEA에서 Java 메서드 우클릭 후 이 위치를 SPEC에 연결 메뉴와 오른쪽 연결 탭이 함께 보이는 화면](images/17-intellij-context-menu.png)

### 화면 설명 스크립트

> "Java 코드에서도 주석을 남기지 않고 연결할 수 있습니다.  
> 연결할 메서드(`update`) 위에서 **우클릭 → `이 위치를 SPEC에 연결…`**을 선택하면 `.devpbara/java.json`에 매핑이 자동으로 기록됩니다."

---

## Scene 16. `연결` 탭에서 Java·TypeScript 매핑 한눈에 보기

![IntelliJ IDEA의 DEV-P-BARA 연결 탭에 SPEC-1과 SPEC-2의 Java 및 TypeScript 매핑이 통합 표시된 화면](images/18-intellij-connected-tree.png)

### 화면 설명 스크립트

> "연결을 마치면 `update()` 메서드 위에도 주석 없이 **`SPEC-1 · 핀 공유 복사 메뉴`** 표시가 생깁니다.  
> 오른쪽 **`DEV-P-BARA` 도구 창의 `연결` 탭**을 열면, VS Code에서 만든 TypeScript 매핑과 IntelliJ에서 만든 Java 매핑이 **`SPEC`별로 한 트리에 통합**되어 표시되고, 항목을 더블클릭해 해당 코드 위치로 바로 이동할 수 있습니다."

- **화면 포인트**
  - 팀 내에서 프론트엔드(VS Code)와 백엔드(IntelliJ)가 서로 다른 IDE를 써도 같은 `.devpbara/*.json` 매핑 규칙을 그대로 공유합니다.

---

[← Part 3으로 돌아가기](03-developer-ide-mapping.md) · [전체 목차 보기](README.md)
