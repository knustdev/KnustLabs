import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import './styles.css';
import { Layout } from './components/Layout';
import { Account } from './pages/Account';
import { Checkout } from './pages/Checkout';
import { CheckoutCancel, CheckoutSuccess } from './pages/CheckoutResult';
import { Landing } from './pages/Landing';
import { Legal } from './pages/Legal';
import { Login } from './pages/Login';
import { NotFound } from './pages/NotFound';

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Landing /> },
      { path: '/checkout', element: <Checkout /> },
      { path: '/checkout/sucesso', element: <CheckoutSuccess /> },
      { path: '/checkout/cancelado', element: <CheckoutCancel /> },
      { path: '/entrar', element: <Login /> },
      { path: '/conta', element: <Account /> },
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
