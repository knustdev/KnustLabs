import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MotionToggle } from './MotionToggle';

describe('MotionToggle', () => {
  it('is a button that offers to pause while motion runs', () => {
    const h = renderToStaticMarkup(<MotionToggle />);
    expect(h).toContain('type="button"');
    expect(h).toContain('Pausar animação');
  });
});
