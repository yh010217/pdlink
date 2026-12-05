# gitlab-sync — Step 3: GitLab 역방향 추적 설정 가이드

GitLab 대상 브랜치(기본 `develop`)에 Push되면 DEV-P-BARA 서버가 **바뀐 파일을 GitLab API로 읽어**(C-25) `@spec` 주석 위치를 저장한다.
기획자가 웹 뷰어에서 핀을 선택하면 **"연결된 코드 N곳"** 과 GitLab 파일·줄 링크가 보인다.

> 코드는 이 폴더가 아니라 **`web/server`(`com.devpbara.gitlab`)·`web/client`** 에 있다 — 서버가 직접 GitLab을 읽고 같은 DB에 저장하므로 (판단 J-3-01).
> 이 폴더는 GitLab 쪽 설정 가이드만 둔다. 계획: [`tasks/step3/00-overview.md`](../tasks/step3/00-overview.md)

## 1. GitLab 토큰 만들기 (서버가 파일을 읽을 때 사용)

권장: 대상 프로젝트(또는 그룹)의 **Access Token**
- GitLab 프로젝트 → Settings → Access Tokens → Add new token
- Role: **Reporter** 이상 / Scopes: **`read_api`** (파일 읽기·비교·코드 검색)
- 만료일 지정 → 만료 전에 교체 필요

개인 토큰(Personal Access Token, `read_api`)도 가능하지만, 사람이 퇴사·권한 변경되면 끊기므로 비권장.

## 2. 서버 설정 (`web/.env`)

```env
GITLAB_URL=https://gitlab.company.com
GITLAB_TOKEN=glpat-xxxxxxxxxxxx
GITLAB_WEBHOOK_SECRET=임의의-긴-문자열        # 3단계 Webhook "Secret token"과 같게
GITLAB_DEFAULT_BRANCH=develop
```

비워 두면 서버는 정상 동작하고 GitLab 기능만 꺼진다. 바꾼 뒤 서버 재시작.

## 3. Webhook 등록 (Push 시 서버에 알림)

GitLab 프로젝트 → Settings → Webhooks → Add new webhook
- URL: `{PUBLIC_BASE_URL}/api/gitlab/webhook` (예: `http://192.168.0.10:8085/api/gitlab/webhook`)
  - **GitLab 서버에서 이 주소로 접속 가능해야** 한다 (사내망·방화벽 확인)
- Secret token: `GITLAB_WEBHOOK_SECRET` 값
- Trigger: **Push events** (브랜치 필터에 대상 브랜치를 넣어도 됨)
- SSL verification: 서버가 http면 끄기
- 저장 후 **Test → Push events** → 응답 202 확인

GitLab이 사설 IP로의 Webhook을 막는 경우: 관리자 설정 Admin → Settings → Network → Outbound requests → "Allow requests to the local network from webhooks" 필요.

## 4. 첫 스캔

- Webhook만 등록해 두면 첫 Push 때 프로젝트가 **자동 등록**되고 전체 스캔된다
- 바로 스캔하려면 웹에서 관리자 계정 → 상단 **GitLab 연동** → 프로젝트 경로(`group/project`)·브랜치 입력 → **등록 + 전체 스캔**
- 상태(스캔 중/완료/실패+메시지)와 링크 개수는 같은 화면에서 확인. 실패하면 메시지에 GitLab 응답이 나온다

## 동작 방식 요약

| 상황 | 동작 |
|---|---|
| 첫 스캔 / 브랜치 변경 / 관리자 "전체 재스캔" | 프로젝트 코드 검색으로 `@spec`이 든 파일을 찾아 모두 읽기 (검색이 안 되면 전체 파일 순회) |
| 이후 Push | 마지막 스캔 커밋 → 새 커밋 사이 **바뀐 파일만** 읽기 (삭제·이름 변경 반영). 변경이 너무 많으면 전체 스캔 |
| 대상 브랜치가 아닌 Push, 브랜치 삭제 | 무시 |
| 바이너리·1MB 초과 파일 | 건너뜀 |

인식 규칙은 [`tasks/spec-comment-format.md`](../tasks/spec-comment-format.md) (웹 "주석 복사" 형식 + `@spec-id: SPEC-n`).

### Space·SPEC 관련 변경

등록된 GitLab 프로젝트에서는 [`.devpbara/changes/` 연결 기록](../tasks/space-change-user-scenarios.md#파일-형식)도 조회한다. **Space 또는 SPEC → 관련 변경**에서 GitLab 커밋·MR로 이동한다. 이 목록은 페이지에서 조회하며, 추가 MR Webhook은 필요 없다. 토큰이 등록된 브랜치와 MR의 소스 프로젝트를 읽을 수 있어야 리뷰 중인 연결을 표시한다.

## 문제 해결

- 관리자 화면 상태가 "실패": 메시지 확인 — `401/403` 토큰 권한, `404` 경로·권한, 연결 실패면 `GITLAB_URL`·네트워크
- Webhook Test가 403: Secret token 불일치 / 서버에 `GITLAB_WEBHOOK_SECRET` 미설정
- 링크가 안 생김: 대상 브랜치에 Push했는지, 주석 형식이 맞는지 (`// @spec: …/view/SPEC-12` 또는 `// @spec: SPEC-12`)
