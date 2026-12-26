import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const main = read('./main.tsx');

describe('route code splitting', () => {
  it('keeps the landing and the portal out of the entry chunk', () => {
    expect(main).not.toMatch(/^import .* from '\.\/(pages\/Landing|portal\/)/m);
    expect(main).toContain("import('./pages/Landing')");
    expect(main).toContain("import('./portal/routes')");
  });

  it('loads the inner Labs pages with the entry, so their text does not wait for a second request', () => {
    for (const page of ['LabsService', 'LabsProject', 'LabsContact']) {
      expect(main).toMatch(new RegExp(`^import \\{ ${page} \\} from './pages/${page}';`, 'm'));
    }
  });

  // A fallback below Layout would mount it before the page, and useReveal would miss [data-reveal].
it('puts one hydrate fallback on the root route', () => {
    expect(main).toMatch(/element: <RootLayout \/>,\s*HydrateFallback: /);
    expect(main.match(/HydrateFallback: /g)).toHaveLength(1);
    // .labs-home brings the dark tokens: the page theme is only loaded with the lazy chunk.
    expect(main).toContain('<div className="labs-home">');
  });

  it('keeps the pill button shape global, not inside the lazy landing css', () => {
    const rule = '.k-btn.ui-btn { border-radius: var(--radius-pill); }';
    expect(read('./design/components.css')).toContain(rule);
    expect(read('./landing-v2.css')).not.toContain(rule);
  });
});
