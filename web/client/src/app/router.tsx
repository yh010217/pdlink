import { createBrowserRouter } from 'react-router';
import { AdminGitLabPage } from '@/pages/admin-gitlab';
import { DocumentListPage } from '@/pages/document-list';
import { DocumentViewerPage } from '@/pages/document-viewer';
import { EmbedViewerPage } from '@/pages/embed-viewer';
import { SpecRedirectPage } from '@/pages/spec-redirect';
import { LoginPage } from '@/pages/login';
import { NotFoundPage } from '@/pages/not-found';
import { EmbedLayout } from './layout/EmbedLayout';
import { RequireAuth } from './layout/RequireAuth';
import { RootLayout } from './layout/RootLayout';

const loadSpacePages = () => import('@/pages/spaces/SpacesPage');

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: (
      <RequireAuth>
        <RootLayout />
      </RequireAuth>
    ),
    children: [
      { path: '/', element: <DocumentListPage /> },
      { path: '/docs/:docId', element: <DocumentViewerPage /> },
      { path: '/view/:specId', element: <SpecRedirectPage /> },
      { path: '/spaces', lazy: async () => ({ Component: (await loadSpacePages()).SpacesPage }) },
      {
        path: '/spaces/favorites',
        lazy: async () => ({ Component: (await loadSpacePages()).FavoriteSpacesPage }),
      },
      { path: '/spaces/new', lazy: async () => ({ Component: (await loadSpacePages()).NewSpacePage }) },
      { path: '/spaces/:id', lazy: async () => ({ Component: (await loadSpacePages()).SpacePage }) },
      { path: '/admin/gitlab', element: <AdminGitLabPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  // IDE Webview 등 iframe용 최소 UI (T1-11)
  {
    path: '/embed',
    element: (
      <RequireAuth>
        <EmbedLayout />
      </RequireAuth>
    ),
    children: [
      { path: 'view/:specId', element: <SpecRedirectPage embed /> },
      { path: 'docs/:docId', element: <EmbedViewerPage /> },
      { path: 'spaces/:id', lazy: async () => ({ Component: (await loadSpacePages()).EmbedSpacePage }) },
    ],
  },
]);
