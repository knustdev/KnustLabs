import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';
import { findElements } from './test-tree';

// Select usa useId, que só roda em render: fixamos o id para chamar o componente como função.
vi.mock('react', async (orig) => ({ ...(await orig<typeof import('react')>()), useId: () => 'sel' }));

const options = [
  { value: 'mensal', label: 'Mensal' },
  { value: 'anual', label: 'Anual', disabled: true },
];

describe('Select', () => {
  it('associates label and select, lists options', () => {
    const h = renderToStaticMarkup(<Select label="Período" id="periodo" options={options} />);
    expect(h).toContain('<label for="periodo"');
    expect(h).toContain('<select id="periodo"');
    expect(h.match(/<option/g)).toHaveLength(2);
    expect(h).toContain('disabled=""');
    expect(h).not.toContain('aria-invalid');
  });

  it('marks the default option as selected', () => {
    const h = renderToStaticMarkup(<Select label="Período" options={options} defaultValue="mensal" />);
    expect(h).toMatch(/<option value="mensal" selected=""/);
  });

  it('reflects the controlled value in the rendered options', () => {
    const h = renderToStaticMarkup(<Select label="Período" options={options} value="mensal" onChange={() => {}} />);
    expect(h).toMatch(/<option value="mensal" selected=""/);
  });

  it('shows the error as an alert and sets aria-invalid', () => {
    const h = renderToStaticMarkup(<Select label="Período" id="p" options={options} error="Escolha um período" />);
    expect(h).toContain('aria-invalid="true"');
    expect(h).toContain('role="alert"');
    expect(h).toContain('aria-describedby="p-error"');
  });

  it('forwards onChange to the native select', () => {
    const onChange = vi.fn();
    const [sel] = findElements(Select({ label: 'Período', options, onChange }), (el) => el.type === 'select');
    expect(sel).toBeDefined();
    (sel!.props.onChange as (e: unknown) => void)({ target: { value: 'mensal' } });
    expect(onChange).toHaveBeenCalledWith({ target: { value: 'mensal' } });
  });
});
