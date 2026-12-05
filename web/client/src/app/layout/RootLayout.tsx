import { useEffect, useState, useSyncExternalStore } from 'react';
import { Outlet, useMatch } from 'react-router';
import { fetchMe, type User } from '@/entities/user';
import { SpaceFavoritesProvider } from '@/features/space-favorites';
import { getAccessToken, subscribeAccessToken } from '@/shared/api';
import { useStoredBoolean } from '@/shared/lib';
import { AppSidebar } from '@/widgets/app-sidebar';

/**
 * 로그인 후 화면 공통 레이아웃: 좌측 내비게이션(접기 가능) + 본문 (T1-17).
 * 접힘 상태는 화면 종류별로 따로 기억 — 문서 뷰어는 목차·핀 목록이 있어 기본 접힘, 나머지는 기본 펼침.
 */
export function RootLayout() {
  const accessToken = useSyncExternalStore(subscribeAccessToken, getAccessToken);
  return (
    <SpaceFavoritesProvider key={accessToken}>
      <WorkspaceLayout />
    </SpaceFavoritesProvider>
  );
}

function WorkspaceLayout() {
  const [me, setMe] = useState<User | null>(null);
  const isViewer = useMatch('/docs/:docId') !== null;
  const [collapsedDefault, setCollapsedDefault] = useStoredBoolean('devpbara.nav.collapsed', false);
  const [collapsedViewer, setCollapsedViewer] = useStoredBoolean(
    'devpbara.nav.collapsed.viewer',
    true,
  );
  const collapsed = isViewer ? collapsedViewer : collapsedDefault;
  const setCollapsed = isViewer ? setCollapsedViewer : setCollapsedDefault;

  useEffect(() => {
    fetchMe()
      .then(setMe)
      .catch(() => setMe(null));
  }, []);

  return (
    <div className={`layout${collapsed ? ' layout--nav-collapsed' : ''}`}>
      <AppSidebar me={me} collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <main className="layout-main">
        <Outlet />
      </main>
    </div>
  );
}
