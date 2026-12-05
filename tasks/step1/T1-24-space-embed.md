# T1-24 IDE 웹뷰에서 Space 읽기

- 우선순위: P1
- 의존: T1-11, T1-23, T2-10, T4-10, C-48
- 상태: ✅ 구현·빌드 완료, 실제 IDE 확인 대기

## 할 일
- [x] VS Code·IntelliJ의 기존 SPEC 웹뷰에서 읽기 전용 Space 화면 열기
- [x] Space ↔ SPEC 핀 이동, 현재 Space의 로컬 Git 변경 연결 확인
- [x] 웹에서 편집하기와 GitLab MR 링크는 브라우저로 열기

## 완료 기준
- 코드에 연결된 SPEC에서 Space로 들어가 본문·SPEC 역할·관련 MR을 읽을 수 있다. 본문의 SPEC 멘션을 눌러 같은 패널에서 핀을 본 뒤 Space와 처음 열었던 SPEC으로 돌아온다.

## 작업 메모
- `/embed/spaces/:id`는 기존 인증, 테마, Markdown 및 변경 표시를 재사용한다. `spaceChanged`로 IDE의 **로컬 관련 변경…** 대상을 현재 Space로 바꾼다.
- 웹 편집은 저장 시 반영되며 revision이 바뀐 경우 충돌을 표시한다. IDE는 저장된 내용을 조회한다.
