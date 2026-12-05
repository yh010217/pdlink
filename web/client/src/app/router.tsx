import { createBrowserRouter } from 'react-router';
import { AdminGitLabPage } from '@/pages/admin-gitlab';
import { DocumentListPage } from '@/pages/document-list';
import { DocumentViewerPage } from '@/pages/document-viewer';
import { EmbedViewerPage } from '@/pages/embed-viewer';
import { SpecRedirectPage } from '@/pages/spec-redirect';
import { LoginPage } from '@/pages/login';
import { NotFoundPage } from '@/pages/not-found';
import { NewSpacePage, SpacePage, SpacesPage } from '@/pages/spaces/SpacesPage';
import { EmbedLayout } from './layout/EmbedLayout';
import { RequireAuth } from './layout/RequireAuth';
import { RootLayout } from './layout/RootLayout';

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
      { path: '/spaces', element: <SpacesPage /> },
      { path: '/spaces/new', element: <NewSpacePage /> },
      { path: '/spaces/:id', element: <SpacePage /> },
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
    ],
  },
]);
