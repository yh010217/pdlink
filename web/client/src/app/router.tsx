import { createBrowserRouter } from 'react-router';
import { DocumentListPage } from '@/pages/document-list';
import { DocumentViewerPage } from '@/pages/document-viewer';
import { SpecRedirectPage } from '@/pages/spec-redirect';
import { LoginPage } from '@/pages/login';
import { NotFoundPage } from '@/pages/not-found';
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
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
