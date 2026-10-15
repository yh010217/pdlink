import { saveAccessToken } from '@/shared/api';
import { applyTheme, isEmbedded, onHostMessage, postToParent } from '@/shared/lib';
import type { router as appRouter } from './router';

/**
 * iframe으로 열렸을 때 부모 창(IDE Webview 등) 메시지 처리 (T1-11).
 * 로그인 화면에서도 setToken을 받아야 하므로 레이아웃이 아닌 앱 시작 시 한 번 등록한다.
 */
export function startEmbedHost(router: typeof appRouter) {
  if (!isEmbedded()) return;

  const theme = new URLSearchParams(window.location.search).get('theme');
  if (theme) applyTheme(theme);

  onHostMessage((message) => {
    switch (message.type) {
      case 'setToken':
        saveAccessToken(message.accessToken, message.expiresIn);
        break;
      case 'goto':
        void router.navigate(`/embed/view/${encodeURIComponent(message.specId)}`);
        break;
      case 'setTheme':
        applyTheme(message.theme);
        break;
    }
  });
  postToParent({ type: 'ready' });
}
