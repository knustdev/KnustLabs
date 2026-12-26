import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CONTACT_PAGE, DETAIL_FIELDS } from '../content/labs';
import { LabsContact } from '../pages/LabsContact';

const render = (path: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <LabsContact />
    </MemoryRouter>,
  );

describe('/contato', () => {
  it('ships in the entry chunk, so its text does not wait for a second request', () => {
    const main = readFileSync(new URL('../main.tsx', import.meta.url), 'utf8');
    expect(main).toContain("element: <LabsContact />");
    expect(main).toContain("path: '/contato'");
  });

  it('renders a labelled control for every field and a required consent', () => {
    const html = render('/contato');
    for (const id of ['name', 'email', 'service', 'problem', 'company', 'segment', 'systems', 'deadline', 'budget', 'extra', 'consent']) {
      expect(html, id).toContain(`for="lead-${id}"`);
      expect(html, id).toContain(`id="lead-${id}"`);
    }
    expect(html).toContain(CONTACT_PAGE.consent);
    expect(html).toContain('href="/privacidade"');
    expect(html).not.toContain('style="');
  });

  it('preselects the service of a valid ?servico and shows its details', () => {
    const html = render('/contato?servico=agentes-de-ia');
    expect(html).toMatch(/<option value="agentes-de-ia" selected="">/);
    for (const f of DETAIL_FIELDS['agentes-de-ia']) expect(html).toContain(`id="lead-details.${f.name}"`);
  });

  it('ignores an invalid slug', () => {
    const html = render('/contato?servico=nada');
    expect(html).toMatch(/<option value="" selected="">/);
    expect(html).not.toContain('lead-details.');
  });

  it('hides the honeypot from the tab order and from screen readers', () => {
    const html = render('/contato');
    expect(html).toMatch(/<div class="lb-hp" aria-hidden="true">.*name="website"/);
    expect(/<input[^>]*name="website"[^>]*>/.exec(html)![0]).toContain('tabindex="-1"');
  });
});
