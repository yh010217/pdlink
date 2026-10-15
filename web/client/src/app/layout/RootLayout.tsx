import { useEffect, useState } from 'react';
import { Link, Outlet } from 'react-router';
import { fetchHealth } from '@/shared/api';

type ServerStatus = 'checking' | 'up' | 'down';

const STATUS_LABEL: Record<ServerStatus, string> = {
  checking: '서버 확인 중',
  up: '서버 연결됨',
  down: '서버 연결 안 됨',
};

export function RootLayout() {
  const [status, setStatus] = useState<ServerStatus>('checking');

  useEffect(() => {
    fetchHealth()
      .then((res) => setStatus(res.status === 'UP' ? 'up' : 'down'))
      .catch(() => setStatus('down'));
  }, []);

  return (
    <div className="layout">
      <header className="layout-header">
        <Link to="/" className="layout-brand">
          뎁피바라 <small>DEV-P-BARA</small>
        </Link>
        <span className={`server-status server-status--${status}`}>{STATUS_LABEL[status]}</span>
      </header>
      <main className="layout-main">
        <Outlet />
      </main>
    </div>
  );
}
