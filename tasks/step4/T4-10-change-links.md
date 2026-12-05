# T4-10 IntelliJ 커밋·MR 연결과 로컬 조회

- 우선순위: P1
- 의존: T4-05, C-47
- 상태: ✅ 구현·빌드 완료, 실제 IDE 확인 대기

## 할 일
- [x] Git Log 커밋 우클릭에서 SPEC·Space 연결
- [x] Tools 메뉴의 MR 연결 및 로컬 관련 변경 조회
- [x] SPEC Tool Window에서 로컬 변경 조회 및 커밋 diff 열기

## 완료 기준
- GitLab 미연동·미푸시 상태에서도 Git Log에서 커밋을 연결하고 로컬 diff를 확인할 수 있다.

## 작업 메모
- Git Log 액션은 JetBrains VCS Log 모듈을 사용하며 로컬 diff는 시스템 Git으로 읽는다. 컴파일·패키징은 IDEA 2025.3.3 기준.
