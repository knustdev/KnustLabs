import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { closeOnEscape, Tooltip } from './Tooltip';

describe('Tooltip', () => {
  it('links trigger to tooltip via aria-describedby, closed by default', () => {
    const h = renderToStaticMarkup(<Tooltip text="Ajuda"><button type="button">?</button></Tooltip>);
    const id = /aria-describedby="([^"]+)"/.exec(h)?.[1];
    expect(id).toBeTruthy();
    expect(h).toContain(`id="${id}"`);
    expect(h).toContain('role="tooltip"');
    expect(h).toContain('data-open="false"');
    expect(h).not.toMatch(/\sstyle=/);
  });
  it('Esc closes, other keys do not', () => {
    const close = vi.fn();
    closeOnEscape({ key: 'a' }, close);
    expect(close).not.toHaveBeenCalled();
    closeOnEscape({ key: 'Escape' }, close);
    expect(close).toHaveBeenCalledTimes(1);
  });
});
