import type { ComponentType } from 'react';
import { Link, useLocation } from 'react-router';
import { logout, type User } from '@/entities/user';
import { useSpaceFavorites } from '@/features/space-favorites';
import {
  IconButton,
  IconDocument,
  IconGitBranch,
  IconLayers,
  IconLogout,
  IconPanelLeftClose,
  IconPanelLeftOpen,
  IconStar,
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
    icon: IconLayers,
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
 * 앱 좌측 내비게이션: 넉넉한 여백(256px / 접힘 76px)과 은은한 활성 상태를 유지한다.
 */
export function AppSidebar({ me, collapsed, onToggle }: AppSidebarProps) {
  const { pathname } = useLocation();
  const { favorites } = useSpaceFavorites();
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || me?.role === 'ADMIN');
  const favoritesPage = pathname === '/spaces/favorites';
  const favoriteOpen = favorites?.some(({ id }) => pathname === `/spaces/${id}`);
  const favoritesActive = favoritesPage || favoriteOpen;

  return (
    <aside className={`sidebar${collapsed ? ' sidebar--collapsed' : ''}`}>
      <div className="sidebar-brand">
        {!collapsed && (
          <Link to="/" className="sidebar-logo" aria-label="뎁피바라 홈" title="뎁피바라 홈">
            <img
              className="sidebar-mark"
              src={`${import.meta.env.BASE_URL}devpbara-logo.svg`}
              width={38}
              height={38}
              alt=""
            />
            <span className="sidebar-brand-text">
              <strong>뎁피바라</strong>
              <small>DEV-P-BARA</small>
            </span>
          </Link>
        )}
        <IconButton
          size="lg"
          className="sidebar-toggle"
          onClick={onToggle}
          aria-label={collapsed ? '메뉴 펼치기' : '메뉴 접기'}
          aria-expanded={!collapsed}
          title={collapsed ? '메뉴 펼치기' : '메뉴 접기'}
        >
          {collapsed ? <IconPanelLeftOpen size={19} /> : <IconPanelLeftClose size={19} />}
        </IconButton>
      </div>

      <nav className="sidebar-nav" aria-label="주 메뉴">
        <span className="sidebar-section-label" aria-hidden="true">
          MAIN
        </span>
        {items.map(({ to, label, icon: Icon, match }) => {
          const active = match(pathname) && (to !== '/spaces' || !favoritesActive);
          return (
            <Link
              key={to}
              to={to}
              className={`sidebar-item${active ? ' sidebar-item--active' : ''}`}
              aria-current={active ? 'page' : undefined}
              aria-label={label}
              title={label}
            >
              <Icon size={19} />
              <span className="sidebar-label">{label}</span>
            </Link>
          );
        })}
        <div className="sidebar-favorites">
          <Link
            to="/spaces/favorites"
            className={`sidebar-item${favoritesActive ? ' sidebar-item--active' : ''}`}
            aria-current={favoritesPage ? 'page' : undefined}
            aria-label="자주 쓰는 Space"
            title="자주 쓰는 Space"
          >
            <IconStar size={19} />
            <span className="sidebar-label">자주 쓰는 Space</span>
          </Link>
          {!collapsed && favorites && favorites.length > 0 && (
            <ul className="sidebar-favorite-list" aria-label="자주 쓰는 Space 바로가기">
              {favorites.map(({ id, title }) => {
                const to = `/spaces/${id}`;
                const active = pathname === to;
                return (
                  <li key={id}>
                    <Link
                      to={to}
                      className={`sidebar-item sidebar-favorite-link${active ? ' sidebar-item--active' : ''}`}
                      aria-current={active ? 'page' : undefined}
                      title={title}
                    >
                      <IconLayers size={15} />
                      <span className="sidebar-label">{title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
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
          <IconLogout size={19} />
          <span className="sidebar-label">로그아웃</span>
          <span className="sidebar-tip" aria-hidden="true">
            로그아웃
          </span>
        </button>
      </div>
    </aside>
  );
}
