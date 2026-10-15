# T4-06 배포 전 확인 (2025.2 빌드 & 실제 IDE 동작)

- 우선순위: P1
- 의존: T4-01~T4-05
- 상태: ⚪ (사용자 결정으로 보류, 2026-10-15)

## 배경
MVP 구현 시 PC에 설치된 **IntelliJ IDEA 2025.3.3**으로만 컴파일했다 (`-PplatformLocalPath`).
최소 지원 버전 2025.2(C-27) 기준 빌드는 IDE 설치본 약 1GB 다운로드가 필요해 **사용자 요청으로 건너뜀**.
→ 2025.3에서만 있는 API를 썼다면 2025.2 IDE에서 플러그인이 실패할 수 있다 (현재 알려진 문제는 없음).

## 할 일
- [ ] 2025.2 기준 빌드: `intellij-plugin`에서 `-PplatformLocalPath` 없이 `gradlew.bat clean buildPlugin` (절차·주의 API: `intellij-plugin/README.md` "배포 전 확인" 1)
- [ ] 컴파일 오류가 있으면 2025.2 API로 수정 → 이 파일 작업 메모에 기록
- [ ] (선택) `gradlew.bat verifyPlugin` 호환성 검사
- [ ] 실제 IDE 동작 체크리스트 (README "배포 전 확인" 2) — 서버 실행 필요, 사용자
- [ ] 확인되면 README 상태 줄·`tasks/step4/00-overview.md` DoD 갱신

## 완료 기준
- 2025.2 기준 `buildPlugin` 성공, zip을 2025.2 이상 IDE에 설치해 Code Vision·호버·패널 동작 확인

## 작업 메모
- 2025.3.3 기준: `buildPlugin` 성공, 파서 테스트 14개 통과 (2026-10-15)
- 컴파일 시 deprecation 경고 1건: `DaemonCodeAnalyzer.restart()` (2025.3에서 deprecated, 2025.2 호환 위해 유지)
