import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import { initMotion } from './lib/motion';
import './styles.css';
import { Layout } from './components/Layout';
import { RootLayout } from './components/RootLayout';
import { Checkout } from './pages/Checkout';
import { CheckoutCancel, CheckoutSuccess } from './pages/CheckoutResult';
import { Legal } from './pages/Legal';
import { Login } from './pages/Login';
import { LabsHome } from './pages/LabsHome';
import { LabsLayout } from './labs/LabsLayout';
import { LabsNotFound } from './pages/LabsNotFound';
// In the entry chunk on purpose: as route chunks, their main text (the LCP) waited for a second request.
import { LabsContact } from './pages/LabsContact';
import { LabsProject } from './pages/LabsProject';
import { LabsService } from './pages/LabsService';

// Route-level lazy (not React.lazy): the router only commits once the page is loaded, so Layout's
// reveal and hash-scroll effects always see the page content.
const portal = (name: keyof typeof import('./portal/routes')) => () =>
  import('./portal/routes').then((m) => ({ Component: m[name] }));

function RouteLoading() {
  return (
    <div className="labs-home">
      <div className="lb-loading" role="status">Carregando…</div>
    </div>
  );
}

const router = createBrowserRouter([
  {
    element: <RootLayout />,
    HydrateFallback: RouteLoading,
    children: [
      {
        element: <LabsLayout />,
        children: [
          { path: '/', element: <LabsHome /> },
          { path: '/servicos/:slug', element: <LabsService /> },
          { path: '/projetos/:slug', element: <LabsProject /> },
          { path: '/contato', element: <LabsContact /> },
          { path: '*', element: <LabsNotFound /> },
        ],
      },
      {
        path: '/conta',
        lazy: portal('PortalShell'),
        children: [
          { index: true, lazy: portal('Overview') },
          { path: 'produto', lazy: portal('Product') },
          { path: 'downloads', lazy: portal('Downloads') },
          { path: 'instalacao', lazy: portal('Installation') },
          { path: 'assistente', lazy: portal('Assistant') },
          { path: 'tutoriais', lazy: portal('Tutorials') },
          { path: 'tutoriais/:slug', lazy: portal('TutorialDetail') },
          { path: 'licenca', lazy: portal('License') },
          { path: 'assinatura', lazy: portal('Billing') },
          { path: 'suporte', lazy: portal('Support') },
          { path: 'configuracoes', lazy: portal('Settings') },
        ],
      },
      {
        element: <Layout />,
        children: [
          { path: '/setup', lazy: () => import('./pages/Landing').then((m) => ({ Component: m.Landing })) },
          { path: '/checkout', element: <Checkout /> },
          { path: '/checkout/sucesso', element: <CheckoutSuccess /> },
          { path: '/checkout/cancelado', element: <CheckoutCancel /> },
          { path: '/entrar', element: <Login /> },
          { path: '/termos', element: <Legal kind="termos" /> },
          { path: '/privacidade', element: <Legal kind="privacidade" /> },
          { path: '/cancelamento', element: <Legal kind="cancelamento" /> },
          { path: '/reembolso', element: <Legal kind="reembolso" /> },
        ],
      },
    ],
  },
]);

initMotion();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
