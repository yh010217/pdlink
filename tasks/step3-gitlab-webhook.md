# Step 3 — GitLab Webhook 기반 역방향 추적 (기획서 → 코드)

> 세부 기획 없음. 참조용 개요. Step 2 이후 task 분리.

## 목표
`develop` 브랜치 Push 시 프로젝트 내 `@spec-id` 주석 위치를 스캔해 서버 DB 갱신.
기획자 웹에서 핀 클릭 시 "현재 3개의 코드(결제 모듈, 검증 로직 등)에 연결됨" 표시, 클릭하면 GitLab 해당 커밋/라인 URL로 이동.

## 흐름 (초안)
1. GitLab Push Webhook 수신 (`ref == refs/heads/develop`), Secret Token 검증
2. 변경 파일만 스캔(diff 기반) 또는 전체 스캔 — 초기 1회 전체, 이후 증분
3. 주석 패턴 매칭 → `{ specId, projectId, filePath, line, commitSha, snippet/심볼명 }` 저장
4. 파일 삭제/주석 제거 시 링크 제거 (해당 파일 기존 레코드 교체)
5. 웹 뷰어 핀 상세에 "연결된 코드" 목록 + `https://gitlab/.../-/blob/{sha}/{path}#L{line}` 링크

## Step 1에 대한 요구 (지금 지켜야 할 것)
- Spec ID 전역 유일, 재사용 금지 (C-03, D-04)
- 삭제된 스펙도 조회 가능해야 "끊어진 참조" 경고 가능
- (선택) 프로젝트 개념(D-07) — GitLab 프로젝트 ↔ 문서 매핑
- 핀 상세 UI에 "연결된 코드" 섹션 들어갈 자리 고려 (T1-08)

## Step 1 구현으로 확정된 것 (2026-10-15)
- 삭제된 스펙도 `GET /api/specs/{id}`가 `deleted: true`로 응답 (C-11) → "끊어진 참조" 판단 가능
- 모든 API 로그인 필요 (C-22) → 스캐너가 서버 API를 쓰려면 서비스 계정 토큰 또는 서버 내부 호출 방식 필요 (Webhook 엔드포인트 자체는 GitLab Secret Token으로 별도 보호)
- `documents.project_id` 컬럼 자리 확보됨 (C-12)

## 신규 데이터 (예상)
```
SpecLink: specId, gitlabProjectId, branch, filePath, line, commitSha, symbol?, scannedAt
```

## 미정
- 스캔 위치: 서버에서 GitLab API로 파일 조회 vs CI Job에서 스캔 후 결과 POST
- 대상 브랜치 확장 (develop 외 main, MR 브랜치 등)
- 존재하지 않는 SPEC ID 참조 시 알림 (MR 코멘트 등)
