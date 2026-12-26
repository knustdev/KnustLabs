import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createToastStore, ToastProvider, TOAST_DURATION_MS, useToast } from './Toast';

describe('toast store', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('adds a toast and removes it after the duration', () => {
    const store = createToastStore(TOAST_DURATION_MS);
    store.show('Salvo', 'success');
    expect(store.getItems()).toHaveLength(1);
    expect(store.getItems()[0]?.tone).toBe('success');
    vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    expect(store.getItems()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(store.getItems()).toHaveLength(0);
  });

  it('dismisses a toast on demand and clears its timer', () => {
    const store = createToastStore(1000);
    const id = store.show('Oi');
    store.show('Outra');
    store.dismiss(id);
    expect(store.getItems().map((t) => t.message)).toEqual(['Outra']);
    expect(vi.getTimerCount()).toBe(1);
  });

  it('notifies subscribers on change and stops after unsubscribe', () => {
    const store = createToastStore(1000);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.show('Oi');
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    store.show('Outra');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('defaults to info tone and clear() cancels pending timers', () => {
    const store = createToastStore(1000);
    store.show('Aviso');
    expect(store.getItems()[0]?.tone).toBe('info');
    store.clear();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('dismiss of an unknown id is a no-op', () => {
    const store = createToastStore(1000);
    const listener = vi.fn();
    store.subscribe(listener);
    store.dismiss(999);
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('ToastProvider', () => {
  it('renders the children and an empty live region', () => {
    const h = renderToStaticMarkup(
      <ToastProvider>
        <p>Conteúdo</p>
      </ToastProvider>,
    );
    expect(h).toContain('<p>Conteúdo</p>');
    expect(h).toContain('class="ui-toast-region"');
  });

  it('always mounts a polite status region and a separate assertive alert region', () => {
    const h = renderToStaticMarkup(<ToastProvider>{null}</ToastProvider>);
    expect(h).toMatch(/<div role="status" aria-live="polite"[^>]*><\/div>/);
    expect(h).toMatch(/<div role="alert" aria-live="assertive"[^>]*><\/div>/);
  });

  it('useToast is null without a provider', () => {
    function Probe() {
      return <span>{useToast() ? 'provider' : 'none'}</span>;
    }
    expect(renderToStaticMarkup(<Probe />)).toContain('none');
    expect(renderToStaticMarkup(<ToastProvider><Probe /></ToastProvider>)).toContain('provider');
  });
});
