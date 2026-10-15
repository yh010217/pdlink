# T4-07 매핑 파일 읽기 & 심볼 위치 찾기

- 우선순위: P0
- 의존: C-30~C-32, [`../spec-link-file-format.md`](../spec-link-file-format.md), (참고) T2-07
- 상태: ⚪

## 할 일
- [ ] 언어별 선언 찾기 (IntelliJ API 의존 없는 순수 Java): `listDeclarations`, `resolve` — PSI 안 씀 (J-L-04, C-26)
- [ ] 매핑 파일 읽기 (gson): 프로젝트 루트 `.devpbara/{lang}[.{name}].json`, 항목 검증
- [ ] 매핑 색인 + 변경 감지 (VFS 리스너로 매핑 파일, 문서 편집 시 다시 해석)
- [ ] 테스트: 형식 문서 예시표 전부 (JUnit, T4-02와 같은 방식)

## 완료 기준
- 예시표 테스트 통과, 빌드 성공

## 작업 메모
- 서버(T3-06)와 같은 Java지만 프로젝트가 달라 코드 공유 안 함 — 예시표로 결과를 맞춤
