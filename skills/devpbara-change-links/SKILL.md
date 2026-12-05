---
name: devpbara-change-links
description: Inspect DEV-P-BARA commit and merge request links, or update their repository-owned .devpbara/changes files when asked.
---

# 커밋·MR 연결과 변경 확인

- SPEC이나 Space에 **직접 연결된 공유 변경**은 MCP `list_related_changes(target)`로 조회한다. `configured=false`면 GitLab 미연동, `partial=true`면 일부 조회 실패다. MR의 `mrState`와 연결 파일의 `onTargetBranch`를 구분한다.
- SPEC에서 관련 Space를 거쳐 MR을 찾으려면 `list_spaces(specId)`로 역할을 확인한 다음 해당 Space를 별도 조회한다. Space를 통해 찾은 MR을 SPEC에 직접 연결된 이력처럼 보고하지 않는다.
- 아직 푸시하지 않은 커밋의 연결과 diff는 해당 로컬 Git 저장소에서 확인한다. GitLab 응답이 비어 있어도 로컬 이력이 없다는 뜻은 아니다.

## 저장소에서 읽기·수정

1. 사용자가 지정한 Git 프로젝트와 변경 대상을 확인한다. 커밋은 로컬 Git에서 해당 객체의 **전체 SHA**를 확인한다. MR은 생성된 뒤 그 번호가 속한 GitLab 프로젝트를 확인한다. 짧은 SHA나 다른 프로젝트의 MR 번호로 기록하지 않는다.
2. 프로젝트 루트 `.devpbara/changes/`의 `commit-<40자 또는 64자 소문자 SHA>.json` 또는 `mr-<프로젝트 내 양의 번호>.json`을 읽는다. 파일은 UTF-8 JSON, 최대 32 KiB이며 기본 형태는 `{"version":1,"targets":["SPEC-51","SPACE-09bc5755-85d5-4779-a155-72053122503b"]}`이다.
3. 연결을 추가하라는 요청이 있으면 확인한 ID를 `targets`에 추가하고 중복을 제거한다. SPEC은 `get_spec`, Space는 `get_space`로 확인한다. 기존의 다른 대상과 필드를 보존하며, 알 수 없는 버전·깨진 JSON은 덮어쓰지 않는다. 저장소 밖으로 향하는 링크 경로에는 쓰지 않는다.
4. 결과 파일을 알려준다. 팀이 볼 수 있으려면 연결 파일도 나중에 Git으로 공유돼야 한다. 기능 자체가 커밋 메시지를 바꾸거나 자동으로 커밋·푸시하거나 MR 설명을 수정하지는 않는다.

로컬에 접근할 수 없으면 VS Code **Changes → SPEC 연결…**이나 IntelliJ **Git Log 우클릭**을 안내한다. 서버 MCP는 저장소의 연결 파일을 수정하지 않는다.
