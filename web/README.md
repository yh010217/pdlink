# web — Step 1: 코어 서버 + 기획자용 웹 뷰어

기획서 이미지/PDF를 올려 캐러셀로 보고, 영역을 드래그해 포스트잇(`SPEC-xxx`)을 발급하는 웹 서비스.
Step 2~4(IDE 플러그인, GitLab 스캐너)가 모두 이 서버의 API를 사용한다.

- 계획: [`tasks/step1/00-overview.md`](../tasks/step1/00-overview.md)
- Task: [`tasks/README.md`](../tasks/README.md) 의 T1-xx
- 기술 스택: 미정 (`tasks/DECISIONS.md` D-01)

## 핵심 기능 (MVP)
1. 다중 이미지 / PDF / 클립보드 붙여넣기 → 캐러셀 뷰어
2. 박스 드래그 → `name`, `description` 입력 → `SPEC-n` 발급
3. [ID 복사] / [주석 템플릿 복사]
4. `/view/SPEC-n` → 해당 페이지 이동 + 박스 하이라이트

## 실행 방법
(스택 확정 후 작성)
