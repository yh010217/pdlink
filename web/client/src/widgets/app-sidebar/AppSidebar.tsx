import type { ComponentType } from 'react';
import { Link, useLocation } from 'react-router';
import { logout, type User } from '@/entities/user';
import {
  IconDocument,
  IconGitBranch,
  IconLogout,
  IconPanelLeftClose,
  IconPanelLeftOpen,
} from '@/shared/ui';

interface AppSidebarProps {
  me: User | null;
  collapsed: boolean;
  onToggle: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<{ size?: number }>;
  /** 현재 경로가 이 메뉴에 속하는지 */
  match: (pathname: string) => boolean;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: '문서',
    icon: IconDocument,
    match: (p) => p === '/' || p.startsWith('/docs/') || p.startsWith('/view/'),
  },
  {
    to: '/spaces',
    label: 'Spaces',
    icon: IconDocument,
    match: (p) => p === '/spaces' || p.startsWith('/spaces/'),
  },
  {
    to: '/admin/gitlab',
    label: 'GitLab 연동',
    icon: IconGitBranch,
    match: (p) => p.startsWith('/admin/gitlab'),
    adminOnly: true,
  },
];

/**
 * 앱 좌측 내비게이션 (T1-17). 접으면 아이콘만 남고 마우스를 올리면 이름이 툴팁으로 뜬다.
 * 선택 메뉴 = 하늘색 배경 + interactive 글자 (DESIGN.md §3 헤더·사이드바).
 */
export function AppSidebar({ me, collapsed, onToggle }: AppSidebarProps) {
  const { pathname } = useLocation();
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || me?.role === 'ADMIN');

  return (
    <aside className={`sidebar${collapsed ? ' sidebar--collapsed' : ''}`}>
      {/* 펼침: 로고 + 접기 버튼 한 줄 / 접힘: 로고 없이 펼치기 버튼만 */}
      <div className="sidebar-brand">
        {!collapsed && (
          <Link to="/" className="sidebar-logo" aria-label="뎁피바라 홈">
            <img
              className="sidebar-mark"
              src={`${import.meta.env.BASE_URL}devpbara-logo.svg`}
              width={40}
              height={40}
              alt=""
            />
            <span className="sidebar-brand-text">
              <strong>뎁피바라</strong>
              <small>DEV-P-BARA</small>
            </span>
          </Link>
        )}
        <button
          type="button"
          className="icon-btn icon-btn--lg sidebar-toggle"
          onClick={onToggle}
          aria-label={collapsed ? '메뉴 펼치기' : '메뉴 접기'}
          aria-expanded={!collapsed}
          title={collapsed ? '메뉴 펼치기' : '메뉴 접기'}
        >
          {collapsed ? <IconPanelLeftOpen size={20} /> : <IconPanelLeftClose size={20} />}
        </button>
      </div>

      <nav className="sidebar-nav" aria-label="주 메뉴">
        {items.map(({ to, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={to}
              to={to}
              className={`sidebar-item${active ? ' sidebar-item--active' : ''}`}
              aria-current={active ? 'page' : undefined}
              aria-label={collapsed ? label : undefined}
            >
              <Icon size={20} />
              <span className="sidebar-label">{label}</span>
              <span className="sidebar-tip" aria-hidden="true">
                {label}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        {me && (
          <div className="sidebar-user" title={`${me.displayName} (${me.loginId})`}>
            <span className="sidebar-avatar" aria-hidden="true">
              {me.displayName.slice(0, 1)}
            </span>
            <span className="sidebar-label sidebar-user-text">
              <span className="sidebar-user-name">{me.displayName}</span>
              <small className="muted">{me.role === 'ADMIN' ? '관리자' : me.loginId}</small>
            </span>
          </div>
        )}
        <button
          type="button"
          className="sidebar-item"
          onClick={logout}
          aria-label={collapsed ? '로그아웃' : undefined}
        >
          <IconLogout size={20} />
          <span className="sidebar-label">로그아웃</span>
          <span className="sidebar-tip" aria-hidden="true">
            로그아웃
          </span>
        </button>
      </div>
    </aside>
  );
}
