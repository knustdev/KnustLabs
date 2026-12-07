import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { applyTheme, initialTheme, type Theme } from './theme';

function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    const t = initialTheme();
    applyTheme(t);
    return t;
  });
  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    setTheme(next);
  };
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm tracking-widest text-muted uppercase">Knust Labs</p>
      <h1 className="mt-2 text-4xl font-semibold">Knust AI Setup</h1>
      <p className="mt-4 text-muted">Fundação do produto. Landing comercial na Fase 02.</p>
      <button
        type="button"
        onClick={toggle}
        className="mt-8 rounded-md bg-accent px-4 py-2 text-accent-fg transition-opacity hover:opacity-90"
      >
        Tema: {theme === 'dark' ? 'escuro' : 'claro'}
      </button>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
