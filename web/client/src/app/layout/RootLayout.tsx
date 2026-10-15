import { useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router';
import { fetchMe, logout, type User } from '@/entities/user';

/** 로그인 후 화면 공통 레이아웃: 상단 바(서비스명, 사용자, 로그아웃). */
export function RootLayout() {
  const [me, setMe] = useState<User | null>(null);

  useEffect(() => {
    fetchMe()
      .then(setMe)
      .catch(() => setMe(null));
  }, []);

  return (
    <div className="layout">
      <header className="layout-header">
        <Link to="/" className="layout-brand">
          뎁피바라 <small>DEV-P-BARA</small>
        </Link>
        <span className="layout-user">
          {me?.role === 'ADMIN' && (
            <Link to="/admin/gitlab" className="muted">
              GitLab 연동
            </Link>
          )}
          {me && (
            <span title={me.loginId}>
              {me.displayName}
              {me.role === 'ADMIN' && <small className="badge">관리자</small>}
            </span>
          )}
          <button type="button" className="btn btn--ghost btn--small" onClick={logout}>
            로그아웃
          </button>
        </span>
      </header>
      <main className="layout-main">
        <Outlet />
      </main>
    </div>
  );
}
