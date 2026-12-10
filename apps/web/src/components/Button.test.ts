import { describe, expect, it } from 'vitest';
import { buttonClasses, labelClasses } from './Button';

describe('labelClasses', () => {
  it('loading keeps the label accessible (no visibility:hidden)', () => {
    expect(labelClasses(true)).toContain('opacity-0');
    expect(labelClasses(true)).not.toContain('invisible');
    expect(labelClasses(false)).not.toContain('opacity-0');
  });
});

describe('buttonClasses', () => {
  it('defaults to primary md', () => {
    const c = buttonClasses();
    expect(c).toContain('bg-accent');
    expect(c).toContain('px-5');
  });

  it('builds secondary lg full width', () => {
    const c = buttonClasses({ variant: 'secondary', size: 'lg', fullWidth: true });
    expect(c).toContain('border-line');
    expect(c).toContain('px-7');
    expect(c).toContain('w-full');
    expect(c).not.toContain('bg-accent ');
  });
});
