import { StrictMode, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import './styles.css';
import { Layout } from './components/Layout';
import { Checkout } from './pages/Checkout';
import { CheckoutCancel, CheckoutSuccess } from './pages/CheckoutResult';
import { Landing } from './pages/Landing';
import { Legal } from './pages/Legal';
import { Login } from './pages/Login';
import { LabsHome } from './pages/LabsHome';
import { LabsLayout } from './labs/LabsLayout';
import { NotFound } from './pages/NotFound';
import { PortalShell } from './portal/PortalShell';
import { Assistant } from './portal/pages/Assistant';
import { Billing } from './portal/pages/Billing';
import { Downloads } from './portal/pages/Downloads';
import { Installation } from './portal/pages/Installation';
import { License } from './portal/pages/License';
import { Overview } from './portal/pages/Overview';
import { Product } from './portal/pages/Product';
import { Settings } from './portal/pages/Settings';
import { Support } from './portal/pages/Support';
import { TutorialDetail } from './portal/pages/TutorialDetail';
import { Tutorials } from './portal/pages/Tutorials';

const LabsService = lazy(() => import('./pages/LabsService').then((m) => ({ default: m.LabsService })));
const LabsProject = lazy(() => import('./pages/LabsProject').then((m) => ({ default: m.LabsProject })));

const LabsContact = lazy(() => import('./pages/LabsContact').then((m) => ({ default: m.LabsContact })));

const router = createBrowserRouter([
  {
    element: <LabsLayout />,
    children: [
      { path: '/', element: <LabsHome /> },
      { path: '/servicos/:slug', element: <LabsService /> },
      { path: '/projetos/:slug', element: <LabsProject /> },
      { path: '/contato', element: <LabsContact /> },
    ],
  },
  {
    path: '/conta',
    element: <PortalShell />,
    children: [
      { index: true, element: <Overview /> },
      { path: 'produto', element: <Product /> },
      { path: 'downloads', element: <Downloads /> },
      { path: 'instalacao', element: <Installation /> },
      { path: 'assistente', element: <Assistant /> },
      { path: 'tutoriais', element: <Tutorials /> },
      { path: 'tutoriais/:slug', element: <TutorialDetail /> },
      { path: 'licenca', element: <License /> },
      { path: 'assinatura', element: <Billing /> },
      { path: 'suporte', element: <Support /> },
      { path: 'configuracoes', element: <Settings /> },
    ],
  },
  {
    element: <Layout />,
    children: [
      { path: '/setup', element: <Landing /> },
      { path: '/checkout', element: <Checkout /> },
      { path: '/checkout/sucesso', element: <CheckoutSuccess /> },
      { path: '/checkout/cancelado', element: <CheckoutCancel /> },
      { path: '/entrar', element: <Login /> },
      { path: '/termos', element: <Legal kind="termos" /> },
      { path: '/privacidade', element: <Legal kind="privacidade" /> },
      { path: '/cancelamento', element: <Legal kind="cancelamento" /> },
      { path: '/reembolso', element: <Legal kind="reembolso" /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
