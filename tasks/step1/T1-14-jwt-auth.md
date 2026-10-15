# T1-14 인증 (JWT access token)

- 우선순위: P0
- 의존: T1-02, C-09, D-09(계정 생성 방식 / 인증 적용 범위)
- 상태: ⚪

## 할 일
- [ ] 로그인 API: `POST /api/auth/login` → access token 발급
  - 응답은 객체로 (`{ accessToken, tokenType: "Bearer", expiresIn }` 등) — 추후 `refreshToken` 필드를 **추가만** 하면 되도록
- [ ] 비밀번호 해시 저장 (BCrypt 등)
- [ ] Spring Security 필터: `Authorization: Bearer <accessToken>` 검증 → 인증 컨텍스트 설정
- [ ] 토큰 발급/검증 로직을 별도 컴포넌트로 분리 (refresh 도입 시 확장 지점)
- [ ] 인증 필요/불필요 경로 설정 (D-09 결정에 따름. 헬스체크·로그인은 공개)
- [ ] 401/403 응답을 공통 에러 포맷(`{ error: { code, message } }`)으로
- [ ] FE: 로그인 화면, 토큰 보관, API 호출 시 헤더 자동 첨부, 401 시 로그인 화면 이동
- [ ] 계정 생성 수단 (D-09: 회원가입 API / 관리자 생성 / 시드 계정)

## 완료 기준
- 로그인 → 토큰으로 보호된 API 호출 성공, 토큰 없거나 만료 시 401

## 작업 메모
- refresh token은 현재 범위 아님. 단, 단일 토큰 전제로 구조를 굳히지 말 것 (C-09)
