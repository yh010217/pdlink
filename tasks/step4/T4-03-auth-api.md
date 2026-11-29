# T4-03 설정·로그인 & API 클라이언트 & 캐시

- 우선순위: P0
- 의존: T4-01, T1-14
- 상태: ✅ (빌드 확인. 실제 서버 연동 확인은 T4-06)

## 할 일
- [x] 설정(애플리케이션 수준, `devpbara.xml`): 서버 주소(기본 `http://localhost:8085`), Code Vision 표시, 호버 이미지 표시 — Settings › Tools › DEV-P-BARA
- [x] 로그인 다이얼로그(아이디·비밀번호) → `POST /api/auth/login`, 토큰은 PasswordSafe에 서버 주소·만료 시각과 함께
- [x] 로그아웃, 401이면 토큰 삭제
- [x] `GET /api/specs/{specId}` 클라이언트 (java.net.http + gson, 10초 타임아웃) — Found / NotFound / Unauthorized / Failed
- [x] 조회 캐시 5분, 실패·로그인 필요 30초, 진행 중 요청 공유, 새로고침 액션
- [x] Tools › DEV-P-BARA 메뉴: 로그인 / 로그아웃 / 스펙 ID로 열기 / 새로고침

## 완료 기준
- 로그인 후 스펙 조회 결과가 캐시되고, 로그인·로그아웃·서버 변경 시 표시가 갱신됨

## 작업 메모
- PasswordSafe 항목: 사용자 이름 칸 = `서버주소|만료시각(ms)`, 비밀번호 칸 = access token. 메모리에도 들고 있어 첫 조회 후엔 저장소를 다시 읽지 않음
- 상태 변경은 `Devpbara.refreshAll()` 한 곳: 캐시 비우기 → 열린 편집기 재계산 → `DevpbaraListener` 알림(패널 토큰 재전송 / 서버 변경 시 패널 초기화)
- 서버 주소 검증: http/https + 호스트 있어야 저장
- JDK API 클라이언트는 HTTP/1.1을 명시해 평문 HTTP에서 `h2c` 업그레이드를 처리하지 못하는 프록시를 통한 로그인 타임아웃을 피한다.
