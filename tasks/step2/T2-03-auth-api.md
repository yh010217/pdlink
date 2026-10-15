# T2-03 로그인 & API 클라이언트 & 캐시

- 우선순위: P0
- 의존: T2-01, C-22
- 상태: ✅ (빌드 확인. 실제 VS Code 동작 확인은 사용자)

## 할 일
- [x] 명령 `DEV-P-BARA: 로그인` — 아이디/비밀번호 입력 → `POST /api/auth/login` → SecretStorage에 토큰+만료 저장
- [x] 명령 `DEV-P-BARA: 로그아웃`
- [x] API 클라이언트: `Authorization: Bearer`, 401 → 토큰 삭제 + "로그인 필요" 상태, 공통 에러 포맷 해석
- [x] `GET /api/specs/{id}` 결과 캐시 (5분, 없는 ID도 캐시), 동시에 같은 ID 요청 합치기
- [x] 명령 `DEV-P-BARA: 새로고침` (캐시 비우기)
- [x] 서버 주소·로그인 상태 변경 시 캐시 비우고 CodeLens 갱신

## 완료 기준
- 로그인 → 스펙 조회 성공, 토큰 만료/무효 시 로그인 안내

## 작업 메모
