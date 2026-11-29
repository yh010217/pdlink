# 주석 포맷 & 인식 규칙 (공통 — Step 1/2/3/4)

C-23 확정. **모든 프로젝트의 파서는 아래 정규식과 예시표를 기준**으로 한다. 언어가 달라(TS / Java·Kotlin) 코드는 공유하지 않고, 이 예시표를 각 프로젝트 테스트로 옮긴다.

## 생성 포맷 (Step 1 "주석 복사")

```
// @spec: {PUBLIC_BASE_URL}/view/SPEC-104 (결제 예외처리)     ← Java·JS·TS 등
# @spec: {PUBLIC_BASE_URL}/view/SPEC-104 (결제 예외처리)      ← Python 등 (C-38)
```

## 인식 정규식

```
@spec(?:-id)?:\s*(?:\S*/view/)?(SPEC-\d+)
```

- 그룹 1 = 스펙 ID
- 주석 기호(`//`, `#`, `--`, `/* */`, `<!-- -->` 등)와 무관 — 줄 어디에 있어도 인식 (문자열 리터럴 안이어도 인식됨: 오탐 허용, 단순성 우선)
- 한 줄에 여러 개 있으면 모두 인식 (global 매칭)
- 대소문자 구분: `@spec`, `SPEC-` 모두 소문자/대문자 그대로만 (`@SPEC`, `spec-1` 불인식)
- 매칭 후 숫자 바로 뒤에 숫자가 아닌 문자가 오는 것은 정규식 특성상 자동 (`SPEC-104abc` → `SPEC-104`)

## 예시표 (테스트 벡터)

| 입력 줄 | 결과 |
|---|---|
| `// @spec: http://localhost:8085/view/SPEC-104 (결제 예외처리)` | `SPEC-104` |
| `# @spec: https://devpbara.example.com/view/SPEC-7` | `SPEC-7` |
| `/* @spec: SPEC-12 */` | `SPEC-12` |
| `// @spec-id: SPEC-1042` | `SPEC-1042` |
| `-- @spec:SPEC-3` (공백 없음) | `SPEC-3` |
| `<!-- @spec: http://h/view/SPEC-5 (a) --> // @spec: SPEC-6` | `SPEC-5`, `SPEC-6` |
| `// @spec: http://h/docs/DOC-1?page=2&highlight=SPEC-9` | 없음 (`/view/` 형식 아님) |
| `// spec: SPEC-1` (`@` 없음) | 없음 |
| `// @SPEC: SPEC-1` (대문자) | 없음 |
| `// @spec: spec-1` (소문자 ID) | 없음 |
| `// @spec: SPEC-` (숫자 없음) | 없음 |
| `// see SPEC-1` (태그 없음) | 없음 |

## 바꿀 때
포맷·정규식을 바꾸면 Step 1(`web/client/src/entities/spec/links.ts`), Step 2 파서, Step 3 스캐너, Step 4 플러그인을 **함께** 바꾸고 이 문서를 먼저 갱신한다.

## 후속 파일 인덱스

[주석 파일 인덱스 계약](spec-comment-index-format.md)(C-39/40)은 위 정규식을 그대로 사용한다.
IDE는 주석이 있는 파일 경로만 JSON에 기록하고, 서버는 소스에서 실제 SPEC ID·줄 번호를 계산한다. VS Code 구현은 완료했고, IntelliJ와 서버 구현은 대기 중이다.
