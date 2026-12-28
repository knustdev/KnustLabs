import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['apps/*/src/**/*.test.{ts,tsx}', 'packages/*/src/**/*.test.ts'],
    // ponytail: the 5s default times out under full-suite load (#12); raise it, revisit if tests get slow in isolation.
    testTimeout: 15_000,
  },
});
