# Step 3 — GitLab 역방향 추적 (기획서 → 코드)

> 2026-10-15 C-25: 서버가 GitLab API로 파일을 읽어 스캔. 세부 판단은 `tasks/JUDGMENTS.md` Step 3 섹션.
>
> 2026-12-05 C-44: T3-06~08은 MCP·Skill의 기획서 → SPEC 흐름 검증 뒤 [재검토](../DEFERRED.md#이번에-미루는-항목)한다.

## 목표
GitLab 대상 브랜치에 Push되면 서버가 바뀐 파일을 GitLab에서 읽어 `@spec` 주석([`../spec-comment-format.md`](../spec-comment-format.md)) 위치를 저장한다.
기획자가 웹 뷰어에서 핀을 선택하면 "연결된 코드 N곳"과 GitLab 파일·라인 링크를 본다.

## 코드 위치 (J-3-01)
서버가 직접 GitLab을 읽고 같은 DB에 저장하므로 **`web/server`(BE)·`web/client`(FE)에 구현**한다.
`gitlab-sync/` 폴더는 GitLab 쪽 설정 가이드(토큰·Webhook)만 둔다.

## 흐름

```
GitLab Push ──Webhook(X-Gitlab-Token)──▶ POST /api/gitlab/webhook ── 즉시 202
                                              │ (백그라운드 1개 스레드, 순서대로)
                                              ▼
                     등록된 프로젝트? (없으면 자동 등록) · 대상 브랜치?
                                              │
          마지막 스캔 커밋 없음 ──▶ 전체 스캔: 프로젝트 검색 API로 "@spec" 포함 파일 찾기 → 파일 읽기
          있음 ──▶ 증분 스캔: compare(마지막 스캔 커밋 → 새 커밋)로 바뀐 파일만 읽기 (삭제·이름변경 반영)
                                              ▼
                       spec_links: 파일 단위로 교체 저장 (specId, 파일, 줄, 커밋, 줄 내용)
```

## 데이터 (V3)
- `gitlab_projects`: GitLab 프로젝트 id·경로·웹 URL, 대상 브랜치, 마지막 스캔 커밋/시각/상태
- `spec_links`: 프로젝트, `spec_id`(SPEC-n의 n — FK 없음, 없는 ID 참조도 기록), 파일 경로, 줄(1-base), 커밋, 줄 내용

## API
| Method | Path | 설명 |
|---|---|---|
| POST | `/api/gitlab/webhook` | GitLab Push Hook. 로그인 대신 `X-Gitlab-Token` = `GITLAB_WEBHOOK_SECRET` 검사 |
| GET | `/api/specs/{specId}/links` | 연결된 코드 목록 (GitLab 라인 URL 포함) |
| GET | `/api/admin/gitlab/projects` | (ADMIN) 등록된 프로젝트·스캔 상태 |
| GET | `/api/gitlab/changes?target={id}` | SPEC·Space의 GitLab 변경. MR 상태와 연결의 대상 브랜치 반영 여부를 구분 |
| POST | `/api/admin/gitlab/projects` | (ADMIN) `{path, branch?}` 등록 + 전체 스캔 |
| POST | `/api/admin/gitlab/projects/{id}/scan` | (ADMIN) 전체 재스캔 |

계약(`GET /api/specs/{specId}`)은 바꾸지 않는다 — 연결 정보는 별도 API.

## 설정 (환경변수)
`GITLAB_URL`, `GITLAB_TOKEN`(read_api 권한 — Project/Group Access Token 권장), `GITLAB_WEBHOOK_SECRET`, `GITLAB_DEFAULT_BRANCH`(기본 `develop`)

## Task

| ID | 작업 | 우선순위 | 상태 |
|---|---|---|---|
| [T3-01](T3-01-gitlab-client.md) | GitLab 설정 & API 클라이언트 | P0 | ✅ |
| [T3-02](T3-02-data-parser.md) | 데이터 모델 & 주석 파서 & 저장소 | P0 | ✅ |
| [T3-03](T3-03-scan-webhook.md) | 스캔(전체/증분) & Webhook | P0 | ✅ |
| [T3-04](T3-04-links-ui.md) | 연결된 코드 API & 뷰어 표시 | P0 | ✅ |
| [T3-05](T3-05-admin-guide.md) | 관리자 화면 & GitLab 설정 가이드 | P1 | ✅ |
| [T3-06](T3-06-mapping-scan.md) | 매핑 파일 스캔 & 연결 저장 (BE) | P0 | ⚪ |
| [T3-07](T3-07-mapping-links-ui.md) | 연결된 코드에 매핑 표시 (FE) | P0 | ⚪ |
| [T3-08](T3-08-comment-index-recovery.md) | 주석 인덱스 스캔 & 정합성 복구 (BE) | P1 | ⚪ 대기 (T3-06 BE 통합 후) |
| [T3-09](T3-09-space-change-links.md) | Space·SPEC의 GitLab 커밋·MR 조회 | P1 | ✅ (실제 GitLab 연동 확인 남음) |

> T3-06/07: 매핑 파일(C-30~C-32, [`../spec-link-file-format.md`](../spec-link-file-format.md))을 스캔해 역방향에 포함. **worktree `../pdlink-web-links`(브랜치 `feature/spec-link-web`)에서 별도 채팅으로 작업** (C-31, J-L-10)

## 후속 주석 인덱스·복구 (C-39/40)

위 흐름은 현재 main의 주석 스캔이다. [T3-08](T3-08-comment-index-recovery.md)에서
[주석 파일 인덱스](../spec-comment-index-format.md)를 보조 정보로 읽고, 미등록 변경 파일 검사·초기 발견·재시작 catch-up을 추가한다.
결과·추적 정보·성공 SHA를 일관되게 확정하며 GitLab JSON에 쓰거나 추가 커밋하지 않는다.
T3-06 BE 통합 후 진행하되 T3-07 FE와 IDE 인덱스 기능은 필수 착수 조건이 아니다.
현재 코드와 후속 설계는 [시퀀스 다이어그램](../diagrams/README.md)에서 구분해 볼 수 있다.

## 완료 기준 (DoD)
- [ ] GitLab에 Webhook 등록 → develop에 `@spec` 주석 Push → 웹 뷰어 핀 선택 시 해당 파일·줄 링크 표시
- [ ] 주석 삭제·파일 삭제·이름 변경 Push 시 링크 갱신

## MVP 이후
- 존재하지 않는/삭제된 SPEC 참조 알림 (MR 코멘트 등), 대상 브랜치 여러 개, VS Code·IntelliJ에 "연결된 코드" 표시
