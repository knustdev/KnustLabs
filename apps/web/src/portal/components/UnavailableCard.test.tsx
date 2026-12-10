import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { UnavailableCard } from './UnavailableCard';

const PROMISE = /em breve|prazo|em até|\bdias?\b|semanas?|meses|será liberad|lançamento|disponível em/i;

describe('UnavailableCard', () => {
  it('shows the neutral Indisponível badge and the default title', () => {
    const h = renderToStaticMarkup(<UnavailableCard />);
    expect(h).toContain('Indisponível');
    expect(h).toContain('Em preparação');
    expect(h).not.toContain('Disponível<');
  });

  it('copy makes no promise of deadline or feature', () => {
    const h = renderToStaticMarkup(<UnavailableCard />);
    expect(h).not.toMatch(PROMISE);
  });

  it('accepts a custom title and description', () => {
    const h = renderToStaticMarkup(<UnavailableCard title="Relatórios" description="Recurso ainda não liberado." />);
    expect(h).toContain('Relatórios');
    expect(h).toContain('Recurso ainda não liberado.');
  });
});
