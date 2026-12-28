import { expect, test, vi } from 'vitest';
import { scrollToAnchor } from './useAnchor';

const fake = (found: boolean) => {
  const scroll = vi.fn();
  const el = { closest: () => ({ scrollIntoView: scroll }), scrollIntoView: vi.fn() };
  return { scroll, doc: { getElementById: () => (found ? el : null) } as unknown as Document };
};

test('scrolls the section that holds the anchor named in the hash', () => {
  const { scroll, doc } = fake(true);
  scrollToAnchor('pay-history', '#pay-history', doc);
  expect(scroll).toHaveBeenCalledWith({ block: 'start' });
});

test('ignores another hash and a missing element', () => {
  const other = fake(true);
  scrollToAnchor('pay-history', '#outra', other.doc);
  expect(other.scroll).not.toHaveBeenCalled();
  expect(() => scrollToAnchor('pay-history', '#pay-history', fake(false).doc)).not.toThrow();
});
