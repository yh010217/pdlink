# T4-01 프로젝트 셋업 & 패키징

- 우선순위: P0
- 의존: C-26~C-29
- 상태: ✅ (2025.3.3 기준 빌드 확인. 2025.2 기준 빌드는 T4-06)

## 할 일
- [x] `intellij-plugin/` Gradle(Groovy) + Wrapper 9.8.1, IntelliJ Platform Gradle Plugin 2.19.0, Java 21 (`release 21`)
- [x] `plugin.xml`: id `com.devpbara.intellij`, 이름 DEV-P-BARA, `com.intellij.modules.platform`만 의존, since-build 252 (build.gradle `pluginConfiguration`)
- [x] 빌드 대상 IDE: 기본 IntelliJ IDEA Community 2025.2 다운로드, `-PplatformLocalPath`로 로컬 설치 IDE 사용
- [x] `buildPlugin` → zip 생성 확인 (`build/distributions/devpbara-intellij-0.1.0.zip`, 플러그인 jar + gson)
- [x] README: 설치·빌드·배포 전 확인·구조

## 완료 기준
- `gradlew buildPlugin` 성공, zip을 Install Plugin from Disk로 설치 가능

## 작업 메모
- IntelliJ Platform Gradle Plugin이 **Java 21 toolchain**을 요구 → JDK 21이 없으면 `-Porg.gradle.java.installations.paths=<IDE>/jbr` (IDE 내장 JBR 21). 이 PC는 JDK 17/25만 있어 이 방법으로 빌드
- `intellijIdea()`는 2025.3+용이라 2025.2는 `intellijIdeaCommunity('2025.2')` 사용
- 테스트 실행 시 플랫폼 환경이 JUnit4 클래스를 찾음 → `testRuntimeOnly junit:junit:4.13.2` (플러그인 FAQ)
- gson의 `error_prone_annotations` 의존성은 제외 (실행 불필요)
- `instrumentCode`, `buildSearchableOptions` 끔 (빌드 시간)
