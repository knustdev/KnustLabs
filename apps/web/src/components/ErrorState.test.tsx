import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { ErrorState } from './ErrorState';
import { findElements } from './test-tree';

describe('ErrorState', () => {
  it('announces title and message as an alert', () => {
    const h = renderToStaticMarkup(<ErrorState title="Não carregamos as faturas" message="Verifique sua conexão." />);
    expect(h).toContain('role="alert"');
    expect(h).toContain('Não carregamos as faturas');
    expect(h).toContain('Verifique sua conexão.');
    expect(h).not.toContain('Tentar novamente');
  });

  it('shows a retry button when onRetry is set', () => {
    const h = renderToStaticMarkup(<ErrorState title="Falha" message="Tente de novo" onRetry={() => {}} />);
    expect(h).toContain('Tentar novamente');
    expect(h).toContain('type="button"');
  });

  it('calls onRetry when the retry button is pressed', () => {
    const onRetry = vi.fn();
    const tree = ErrorState({ title: 'Falha', message: 'Tente de novo', onRetry });
    const [button] = findElements(tree, (el) => el.type === Button);
    expect(button).toBeDefined();
    (button?.props.onClick as () => void)();
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
