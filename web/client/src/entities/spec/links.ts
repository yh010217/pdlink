/**
 * 코드에 붙일 링크·주석 문자열.
 * 짧은 공유 URL은 현재 접속 주소(origin) 기준 — 배포 시 PUBLIC_BASE_URL과 같은 주소로 접속한다는 전제.
 */

/** `https://<host>/view/SPEC-104` */
export function specShortUrl(specId: string): string {
  return `${window.location.origin}/view/${specId}`;
}

/**
 * 주석 템플릿. ⚠ 포맷은 D-06 미정 — 확정되면 여기만 바꾼다.
 * Step 2/3 파서 정규식 초안 `@spec(?:-id)?:\s*(?:\S*\/view\/)?(SPEC-\d+)` 과 맞출 것 (T1-09).
 */
export function specCommentTemplate(specId: string, name: string): string {
  return `// @spec: ${specShortUrl(specId)} (${name})`;
}
