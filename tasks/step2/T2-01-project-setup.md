# T2-01 프로젝트 셋업 & 패키징

- 우선순위: P0
- 의존: -
- 상태: ✅ (빌드 확인. 실제 VS Code 동작 확인은 사용자)

## 할 일
- [x] `vscode-extension/` TypeScript 프로젝트 (`package.json` manifest, `tsconfig`, `.vscodeignore`, `.gitignore`)
- [x] 명령·설정 contributes 정의
- [x] 스크립트: `npm run build`(tsc), `npm run watch`, `npm run package`(.vsix)
- [x] 디버그 실행 설정 `.vscode/launch.json` (Extension Development Host)
- [x] README: 설치·사용·개발 방법

## 완료 기준
- `npm run build` 성공, `npm run package`로 `.vsix` 생성

## 작업 메모
- `npm run package`로 `.vsix`(약 18KB) 생성 확인. 런타임 의존성 없음 → `--no-dependencies`
- engines `^1.90.0` + `@types/vscode` 1.90.0 고정 (구버전 VS Code 호환, 내장 fetch 사용 가능 버전)
- TypeScript 7(네이티브 tsc) 사용 — 문제 시 5.x로 내려도 코드 변경 없음
