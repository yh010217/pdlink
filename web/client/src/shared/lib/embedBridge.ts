/**
 * Embed(iframe) 모드에서 부모 창(VS Code Webview 등)과 주고받는 postMessage 규약 (T1-11).
 *
 * 부모 → 뷰어
 *   { source: 'devpbara-host', type: 'goto', specId: 'SPEC-1' }                  스펙 위치로 이동
 *   { source: 'devpbara-host', type: 'setToken', accessToken, expiresIn }       로그인 토큰 전달 (익스텐션이 로그인한 경우)
 *   { source: 'devpbara-host', type: 'setTheme', theme: 'light' | 'dark' }
 * 뷰어 → 부모
 *   { source: 'devpbara', type: 'ready' }
 *   { source: 'devpbara', type: 'specChanged', specId: 'SPEC-1' | null }
 *   { source: 'devpbara', type: 'spaceChanged', spaceId: 'SPACE-…' }
 *   { source: 'devpbara', type: 'loginRequired' }
 */

export type HostMessage =
  | { source: 'devpbara-host'; type: 'goto'; specId: string }
  | { source: 'devpbara-host'; type: 'setToken'; accessToken: string; expiresIn: number }
  | { source: 'devpbara-host'; type: 'setTheme'; theme: 'light' | 'dark' };

export type EmbedMessage =
  | { type: 'ready' }
  | { type: 'specChanged'; specId: string | null }
  | { type: 'spaceChanged'; spaceId: string }
  | { type: 'loginRequired' };

export function isEmbedded(): boolean {
  return window.parent !== window;
}

export function postToParent(message: EmbedMessage) {
  if (!isEmbedded()) return;
  // 부모 출처(vscode-webview:// 등)를 미리 알 수 없어 '*' 사용. ID 외에 본문·토큰은 보내지 않으며,
  // 어떤 출처가 뷰어를 iframe으로 띄울 수 있는지는 서버 CSP frame-ancestors로 제한한다.
  window.parent.postMessage({ source: 'devpbara', ...message }, '*');
}

/** SPEC을 열기 전의 Space 경로만 되돌아가기 링크로 허용한다. */
export function spaceReturnPath(search: URLSearchParams): string | undefined {
  const path = search.get('returnToSpace');
  if (path && /^\/embed\/spaces\/SPACE-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}(?:\?fromSpec=SPEC-\d+)?$/.test(path)) {
    return path;
  }
}

/** 부모 창이 보낸 메시지만 받는다. 반환값은 구독 해제 함수. */
export function onHostMessage(handler: (message: HostMessage) => void): () => void {
  const listener = (e: MessageEvent) => {
    if (e.source !== window.parent) return;
    const data = e.data as Partial<HostMessage> | null;
    if (data && data.source === 'devpbara-host' && typeof data.type === 'string') {
      handler(data as HostMessage);
    }
  };
  window.addEventListener('message', listener);
  return () => window.removeEventListener('message', listener);
}

/** html[data-theme]로 다크 테마 전환 (tokens.css의 의미 토큰 덮어쓰기) */
export function applyTheme(theme: string | null) {
  document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
}
