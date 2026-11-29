# T1-14 인증 (JWT access token)

- 우선순위: P0
- 의존: T1-02, C-09, C-21, C-22
- 상태: ✅ (관리자 승인 화면 제외 — 현재 승인 차별 없음)

## 할 일
- [x] 로그인 API: `POST /api/auth/login` → `{ accessToken, tokenType: "Bearer", expiresIn }` — refresh 추가 시 필드만 추가
- [x] 회원가입 API: `POST /api/auth/signup` (C-21 자체 가입). 첫 가입자는 ADMIN+승인, 이후 MEMBER+승인대기
- [x] 승인 구조: `users.status`(PENDING/APPROVED), `AUTH_APPROVAL_REQUIRED=false`(기본) → 승인 여부와 무관하게 로그인 가능 ("조용히 회원가입")
- [x] 관리자 API: `GET /api/admin/users?status=PENDING`, `POST /api/admin/users/{id}/approve`
- [x] 비밀번호 해시 (Spring Security DelegatingPasswordEncoder = bcrypt)
- [x] `Authorization: Bearer <accessToken>` 검증 — Spring Security OAuth2 Resource Server (HS256)
- [x] 토큰 발급을 `TokenIssuer` 인터페이스로 분리 (`JwtTokenIssuer`) — refresh 도입 시 확장 지점
- [x] 인증 범위 (C-22): 헬스체크·가입·로그인·서명된 파일 URL만 공개, 나머지 전부 로그인. `/api/admin/**`는 ADMIN
- [x] 401/403 응답을 공통 에러 포맷으로
- [x] `GET /api/auth/me`
- [x] FE: 로그인/회원가입 화면(`/login`), 토큰 localStorage 보관(만료 시각 포함), API 호출 시 헤더 자동 첨부, 401 시 토큰 삭제 → 로그인 화면(`?redirect=`로 복귀), 상단 바 로그아웃
- [ ] FE: 관리자 승인 화면 — 현재 승인 차별이 없어 후순위 (API만 제공)

## 완료 기준
- 로그인 → 토큰으로 보호된 API 호출 성공, 토큰 없거나 만료 시 401

## 작업 메모
- refresh token은 현재 범위 아님. 단, 단일 토큰 전제로 구조를 굳히지 말 것 (C-09)
- 공개 경로에서는 Authorization 헤더를 무시(만료 토큰이 붙어 있어도 로그인·가입 가능)
- 토큰 클레임: `sub`=회원 id, `loginId`, `role`. 컨트롤러에서 `@AuthenticationPrincipal Jwt` → `LoginUser.from(jwt)`
- 승인 강제를 켜도 이미 발급된 토큰은 만료 전까지 유효 (12h)
- 판단 근거: `tasks/JUDGMENTS.md` T1-14
- 후속 SSO 검토는 [T1-20](T1-20-cloudoc-sso.md)과 [도입 계획](../sso-integration-plan.md) 참고. `TokenIssuer`와 내부 사용자 ID를 재사용하는 방향이며 아직 미구현이다.
