/** Contact form logic: query preselection, payload, validation, idempotency key and POST /leads. */
import { LEAD_PUBLIC_ID_RE, LEAD_SERVICES, leadInvalidFields, leadRequestSchema, type LeadService } from '@knust/validation/leads';
import { z } from 'zod';
import { CONTACT_PAGE, DETAIL_FIELDS } from '../content/labs';

// The CSP has no 'unsafe-eval': stop zod from probing `new Function`, which would log a violation.
z.config({ jitless: true });

const TIMEOUT_MS = 30_000;

/** Form order: drives the error order, so the first key is the field to focus. */
const FIELDS = ['name', 'email', 'service', 'problem', 'company', 'segment', 'systems', 'deadline', 'budget', 'extra', 'consent'] as const;
type TextField = Exclude<(typeof FIELDS)[number], 'consent' | 'service'>;

export type LeadFormValues = Record<TextField, string> & {
  service: LeadService | '';
  /** Valid `?servico` slug the visitor arrived with. */
  querySlug: LeadService | '';
  details: Record<string, string>;
  consent: boolean;
  website: string;
};
export type LeadPayload = z.output<typeof leadRequestSchema>;
/** Keys are field names (`email`, `details.channel`), values the message to show. */
export type LeadErrors = Record<string, string>;

export const isService = (v: string | null): v is LeadService => (LEAD_SERVICES as readonly string[]).includes(v ?? '');

export function initialValues(search: string): LeadFormValues {
  const query = new URLSearchParams(search).get('servico');
  const slug = isService(query) ? query : '';
  return {
    name: '', email: '', company: '', segment: '', problem: '', systems: '', deadline: '', budget: '', extra: '',
    service: slug,
    querySlug: slug,
    details: {},
    consent: false,
    website: '',
  };
}

export function errorsFor(names: readonly string[]): LeadErrors {
  const messages: Record<string, string> = CONTACT_PAGE.fieldErrors;
  const order = (n: string) => {
    // Detail fields sit between the problem and the optional fields.
    if (n.startsWith('details.')) return FIELDS.indexOf('problem') + 0.5;
    return (FIELDS as readonly string[]).indexOf(n);
  };
  return Object.fromEntries(
    [...names]
      .filter((n) => order(n) >= 0)
      .sort((a, b) => order(a) - order(b))
      .map((n) => [n, messages[n.startsWith('details.') ? 'detail' : n]!]),
  );
}

export function validateLead(v: LeadFormValues): { ok: true; payload: LeadPayload } | { ok: false; errors: LeadErrors } {
  const details = Object.fromEntries(
    (v.service ? DETAIL_FIELDS[v.service] : []).flatMap(({ name }) => {
      const value = v.details[name]?.trim();
      return value ? [[name, value]] : [];
    }),
  );
  const parsed = leadRequestSchema.safeParse({
    name: v.name,
    email: v.email,
    service: v.service,
    problem: v.problem,
    company: v.company,
    segment: v.segment,
    systems: v.systems,
    deadline: v.deadline,
    budget: v.budget,
    extra: v.extra,
    consent: v.consent,
    source: { ...(v.querySlug && { servico: v.querySlug }), path: 'contato' },
    ...(Object.keys(details).length > 0 && { details }),
    ...(v.website && { website: v.website }),
  });
  if (parsed.success) return { ok: true, payload: parsed.data };
  // An unknown service fails the discriminator alone, so the other fields are checked against `outro`.
  if (!v.service) {
    const rest = validateLead({ ...v, service: 'outro' });
    return { ok: false, errors: errorsFor(['service', ...(rest.ok ? [] : Object.keys(rest.errors))]) };
  }
  return { ok: false, errors: errorsFor(leadInvalidFields(parsed.error)) };
}

/** Same content, same key (a resend returns the same lead); changed content, new key. */
export function createKeyTracker(newKey: () => string = () => crypto.randomUUID()) {
  let last: { content: string; key: string } | undefined;
  return (payload: LeadPayload): string => {
    const content = JSON.stringify(payload);
    if (last?.content !== content) last = { content, key: newKey() };
    return last.key;
  };
}

export type SubmitResult =
  | { kind: 'ok'; id: string }
  | { kind: 'validation'; fields: string[] }
  | { kind: 'rate' | 'unavailable' | 'network' | 'server' };

export async function submitLead(payload: LeadPayload, fetchFn: typeof fetch = fetch): Promise<SubmitResult> {
  let response: Response;
  try {
    response = await fetchFn('/leads', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return { kind: 'network' };
  }
  if (response.status === 429) return { kind: 'rate' };
  if (response.status === 503) return { kind: 'unavailable' };
  const body = (await response.json().catch(() => null)) as { id?: unknown; error?: { fields?: unknown } } | null;
  if (response.status === 400) {
    const fields = Array.isArray(body?.error?.fields) ? body.error.fields.filter((f): f is string => typeof f === 'string') : [];
    return { kind: 'validation', fields: Object.keys(errorsFor(fields)) };
  }
  if (response.status === 201 && typeof body?.id === 'string' && LEAD_PUBLIC_ID_RE.test(body.id)) return { kind: 'ok', id: body.id };
  return { kind: 'server' };
}
