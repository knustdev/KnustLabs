import { describe, expect, it, vi } from 'vitest';
import { watchNear } from './Layout';

class FakeIO {
  static last: FakeIO | undefined;
  disconnected = false;
  observed: unknown[] = [];
  constructor(
    public cb: (e: Array<{ isIntersecting: boolean }>) => void,
    public opts: { rootMargin: string },
  ) {
    FakeIO.last = this;
  }
  observe(el: unknown) {
    this.observed.push(el);
  }
  disconnect() {
    this.disconnected = true;
  }
}
const IO = FakeIO as unknown as typeof IntersectionObserver;

describe('watchNear', () => {
  it('mounts immediately without IntersectionObserver', () => {
    const on = vi.fn();
    watchNear(() => null, on, { observe: undefined });
    expect(on).toHaveBeenCalledTimes(1);
  });

  it('fires once when intersecting, then disconnects', () => {
    const on = vi.fn();
    const el = {} as Element;
    watchNear(() => el, on, { observe: IO });
    const io = FakeIO.last!;
    expect(io.opts.rootMargin).toBe('100% 0px');
    expect(io.observed).toEqual([el]);
    io.cb([{ isIntersecting: false }]);
    expect(on).not.toHaveBeenCalled();
    io.cb([{ isIntersecting: true }]);
    io.cb([{ isIntersecting: true }]);
    expect(on).toHaveBeenCalledTimes(1);
    expect(io.disconnected).toBe(true);
  });

  it('retries until element appears', () => {
    const on = vi.fn();
    const queue: Array<() => void> = [];
    let el: Element | null = null;
    watchNear(() => el, on, { observe: IO, raf: (cb) => queue.push(cb), caf: () => {} });
    el = {} as Element;
    queue.shift()!();
    expect(FakeIO.last!.observed).toEqual([el]);
    expect(on).not.toHaveBeenCalled();
  });

  it('falls back to mounting after maxTries', () => {
    const on = vi.fn();
    const queue: Array<() => void> = [];
    watchNear(() => null, on, { observe: IO, raf: (cb) => queue.push(cb), caf: () => {}, maxTries: 3 });
    while (queue.length) queue.shift()!();
    expect(on).toHaveBeenCalledTimes(1);
  });

  it('cleanup stops further firing', () => {
    const on = vi.fn();
    const stop = watchNear(() => ({}) as Element, on, { observe: IO });
    stop();
    FakeIO.last!.cb([{ isIntersecting: true }]);
    expect(on).not.toHaveBeenCalled();
  });
});
