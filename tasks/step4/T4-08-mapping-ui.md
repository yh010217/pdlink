# T4-08 매핑 표시 & 연결 추가/삭제

- 우선순위: P0
- 의존: T4-07, T4-04, T4-05, (참고) T2-08
- 상태: ✅ (2025.3.3 기준 buildPlugin 성공, 실제 IDE 동작은 사용자 확인)

## 할 일
- [x] 선언 줄 위 Code Vision: `SPEC-104 · 이름` / `SPEC-104 외 2` → 클릭 시 팝업 목록 → 선택하면 Tool Window
- [x] 끊어진 연결 표시 (트리 ⚠, 매핑 파일에 경고)
- [x] Tool Window에 "연결" 탭: SPEC별 → 위치 목록, 더블클릭 시 이동, 끊어진 연결 ⚠
- [x] 액션 "이 위치를 SPEC에 연결" (편집기 우클릭 + Tools › DEV-P-BARA) / "연결 삭제"
- [x] 쓰기 규칙 J-L-09, README 갱신

## 완료 기준
- VS Code(T2-08)와 같은 흐름 동작 (빌드 확인, 실제 동작은 사용자)

## 작업 메모
- 이름 변경 리팩터링 자동 반영(Java PSI 있는 IDE만)은 MVP 이후 (J-L-08)
- 기존 주석 Code Vision은 유지. 매핑 전용 Provider를 추가하며 캐시를 공유. 기획서를 열 때 "연결" 탭이 아닌 기존 브라우저 탭을 선택.
- 결과 ZIP: `intellij-plugin/build/distributions/devpbara-intellij-0.1.0.zip`. 서버·IDE 실행은 생략.
