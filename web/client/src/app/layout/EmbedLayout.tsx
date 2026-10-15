import { useEffect } from 'react';
import { Outlet, useSearchParams } from 'react-router';
import { applyTheme } from '@/shared/lib';

/**
 * Embed(iframe) 모드 레이아웃 (T1-11). 상단 바 없음, `?theme=dark` 지원.
 * 부모 창 메시지 처리는 app/embedHost.ts (로그인 화면에서도 받아야 해서 앱 최상위에서 처리).
 */
export function EmbedLayout() {
  const [searchParams] = useSearchParams();
  const theme = searchParams.get('theme');

  useEffect(() => {
    if (theme) applyTheme(theme);
  }, [theme]);

  return (
    <div className="embed-layout">
      <Outlet />
    </div>
  );
}
