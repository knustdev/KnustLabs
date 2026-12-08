import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import './styles.css';
import { Layout } from './components/Layout';
import { Landing } from './pages/Landing';
import { Legal } from './pages/Legal';
import { NotFound } from './pages/NotFound';
import { applyTheme, initialTheme } from './theme';

applyTheme(initialTheme());

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Landing /> },
      { path: '/termos', element: <Legal kind="termos" /> },
      { path: '/privacidade', element: <Legal kind="privacidade" /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
