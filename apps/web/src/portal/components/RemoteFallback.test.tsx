import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RemoteFallback, remoteMessage } from './RemoteFallback';

const err = (kind: 'auth' | 'forbidden' | 'server' | 'network' | 'timeout' | 'invalid_response', retryable: boolean, httpStatus?: number) =>
  ({ status: 'error', kind, retryable, ...(httpStatus ? { httpStatus } : {}) }) as const;

describe('remoteMessage', () => {
  it('has a distinct message per result', () => {
    const texts = [
      remoteMessage({ status: 'empty' }),
      remoteMessage({ status: 'notAvailable' }),
      remoteMessage(err('auth', false)),
      remoteMessage(err('forbidden', false)),
      remoteMessage(err('server', true, 500)),
      remoteMessage(err('server', true, 429)),
      remoteMessage(err('network', true)),
      remoteMessage(err('timeout', true)),
      remoteMessage(err('invalid_response', false)),
    ];
    expect(new Set(texts).size).toBe(texts.length);
    expect(texts[1]).toBe('Recurso ainda não disponível');
  });
});

describe('RemoteFallback', () => {
  const view = (remote: Parameters<typeof RemoteFallback>[0]['remote'], onRetry = () => {}) =>
    renderToStaticMarkup(<RemoteFallback remote={remote} title="T" onRetry={onRetry} />);

  it('offers retry only for retryable errors', () => {
    expect(view(err('network', true))).toContain('Tentar novamente');
    expect(view(err('forbidden', false))).not.toContain('Tentar novamente');
    expect(view({ status: 'notAvailable' })).not.toContain('Tentar novamente');
  });

  it('empty renders the empty state', () => {
    expect(view({ status: 'empty' })).toContain('kp-state-empty');
  });
});
