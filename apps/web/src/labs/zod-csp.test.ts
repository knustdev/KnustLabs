import { expect, it, vi } from 'vitest';

// The CSP has no 'unsafe-eval'. Zod probes `new Function` while a schema is built, so the order of imports matters.
it('builds the contact page schemas without probing eval', async () => {
  let probes = 0;
  vi.stubGlobal('Function', new Proxy(Function, {
    construct(target, args) {
      probes += 1;
      return Reflect.construct(target, args);
    },
  }));
  try {
    const { LabsContact } = await import('../pages/LabsContact');
    expect(LabsContact).toBeDefined();
    expect(probes).toBe(0);
  } finally {
    vi.unstubAllGlobals();
  }
});
