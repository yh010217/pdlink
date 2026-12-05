# T2-10 VS Code 커밋·MR 연결과 로컬 조회

- 우선순위: P1
- 의존: T2-05, C-47
- 상태: ✅ 구현·빌드 완료, 실제 IDE 확인 대기

## 할 일
- [x] Changes 헤더 버튼에서 Git 저장소·최근 커밋 선택
- [x] MR 번호·SPEC/Space 연결을 `.devpbara/changes/`에 기록
- [x] SPEC 패널과 명령 목록에서 로컬 변경 조회 및 커밋 diff 열기

## 완료 기준
- GitLab 미연동·미푸시 상태에서도 커밋에 연결하고 로컬 diff를 확인할 수 있다.

## 작업 메모
- VS Code 기본 Git 확장의 `getAPI(1)`을 사용한다. 커밋 목록은 현재 HEAD의 최근 100개.
