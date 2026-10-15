import { createBrowserRouter } from 'react-router';
import { DocumentListPage } from '@/pages/document-list';
import { DocumentViewerPage } from '@/pages/document-viewer';
import { SpecRedirectPage } from '@/pages/spec-redirect';
import { LoginPage } from '@/pages/login';
import { NotFoundPage } from '@/pages/not-found';
import { RootLayout } from './layout/RootLayout';

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: '/', element: <DocumentListPage /> },
      { path: '/docs/:docId', element: <DocumentViewerPage /> },
      { path: '/view/:specId', element: <SpecRedirectPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
