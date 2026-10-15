# T4-07 매핑 파일 읽기 & 심볼 위치 찾기

- 우선순위: P0
- 의존: C-30~C-32, [`../spec-link-file-format.md`](../spec-link-file-format.md), (참고) T2-07
- 상태: ✅ (2025.3.3 기준 빌드 및 테스트 코드 컴파일 확인, 테스트 실행·실제 IDE 확인은 사용자)

## 할 일
- [x] 언어별 선언 찾기 (IntelliJ API 의존 없는 순수 Java): `MappingSyntax.list`, `resolve` — PSI 안 씀 (J-L-04, C-26)
- [x] 매핑 파일 읽기 (gson): 프로젝트 루트 `.devpbara/{lang}[.{name}].json`, 항목 검증
- [x] 매핑 색인 + 변경 감지 (VFS 리스너로 매핑 파일, 문서 편집 시 다시 해석)
- [x] 공통 예시표 기반 JUnit 테스트 작성·컴파일 (선언 목록·오버로드·음성 사례·JSON 보존, 실행은 생략)

## 완료 기준
- 빌드 성공. 사용자 검증 범위(빌드만)에 따라 테스트 실행은 별도 확인.

## 작업 메모
- 서버(T3-06)와 같은 Java지만 프로젝트가 달라 코드 공유 안 함 — 예시표로 결과를 맞춤
- `mapping/MappingSyntax.java`(순수 텍스트 해석), `MappingFile.java`(gson 파싱·편집), `MappingService.java`(프로젝트 색인). VFS/문서 이벤트 후 300ms 모아서 백그라운드 ReadAction에서 갱신.
