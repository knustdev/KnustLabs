// Imports only zod on purpose: the front-end shares this schema (never import env.ts here).
import { z, type ZodError } from 'zod';

export const LEAD_SERVICES = [
  'automatizacao-de-processos',
  'agentes-de-ia',
  'desenvolvimento-de-software',
  'desenvolvimento-web',
  'integracoes-e-apis',
  'outro',
] as const;
export type LeadService = (typeof LEAD_SERVICES)[number];

/** KL-YYYYMMDD-XXXX, Crockford base32 (no I, L, O, U). */
export const LEAD_PUBLIC_ID_RE = /^KL-[0-9]{8}-[0-9A-HJKMNP-TV-Z]{4}$/;

/** Version of the consent text shown at the form. Stored with each lead; bump when the text changes. */
export const LEAD_CONSENT_VERSION = '2026-12-22';

const MAX_DETAILS_BYTES = 4096;
const CONTROL = /[\p{Cc}\p{Zl}\p{Zp}]/gu;

/** One line: control chars and any whitespace run become a single space. */
const oneLine = (v: string) => v.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim();

/** Keeps `\n` only (at most one blank line); everything else is the one-line rule. */
const multiLine = (v: string) =>
  v
    .replace(/\r\n?/g, '\n')
    .replace(/(?!\n)[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/** Counts code points, like Postgres char_length (an emoji is 1, not 2). */
const codePoints = (min: number, max: number) =>
  z.string().refine((v) => {
    const n = [...v].length;
    return n >= min && n <= max;
  });

const text = (max: number, o: { min?: number; multiline?: boolean } = {}) =>
  z
    .string()
    .transform(o.multiline ? multiLine : oneLine)
    .pipe(codePoints(o.min ?? 0, max));

const optionalText = (max: number, o: { multiline?: boolean } = {}) =>
  text(max, o)
    .transform((v) => v || undefined)
    .optional();

const detailText = () => text(300).transform((v) => v || undefined).optional();

const encoder = new TextEncoder();
const capped = <T extends z.ZodType>(schema: T) =>
  schema.refine((d) => encoder.encode(JSON.stringify(d)).length <= MAX_DETAILS_BYTES, 'details too large');

/** Per-service structured answers: short strings or enums, never free HTML. */
const DETAILS = {
  'automatizacao-de-processos': capped(
    z.object({
      currentTools: detailText(),
      volume: z.enum(['baixo', 'medio', 'alto']).optional(),
      frequency: z.enum(['diaria', 'semanal', 'mensal', 'eventual']).optional(),
    }).strict(),
  ),
  'agentes-de-ia': capped(
    z.object({
      channel: z.enum(['whatsapp', 'site', 'email', 'interno', 'outro']).optional(),
      dataSources: detailText(),
      humanHandoff: z.enum(['sim', 'nao', 'nao-sei']).optional(),
    }).strict(),
  ),
  'desenvolvimento-de-software': capped(
    z.object({
      platform: z.enum(['web', 'mobile', 'desktop', 'api', 'outro']).optional(),
      stage: z.enum(['ideia', 'prototipo', 'em-andamento', 'legado']).optional(),
      stack: detailText(),
    }).strict(),
  ),
  'desenvolvimento-web': capped(
    z.object({
      siteType: z.enum(['institucional', 'landing-page', 'loja', 'sistema-web', 'outro']).optional(),
      hasDesign: z.enum(['sim', 'nao', 'parcial']).optional(),
      references: detailText(),
    }).strict(),
  ),
  'integracoes-e-apis': capped(
    z.object({
      integrationType: z.enum(['api-rest', 'webhook', 'arquivo', 'banco-de-dados', 'outro']).optional(),
      direction: z.enum(['uma-via', 'duas-vias', 'nao-sei']).optional(),
      systemsInvolved: detailText(),
    }).strict(),
  ),
  outro: capped(z.object({}).strict()),
} as const satisfies Record<LeadService, z.ZodType>;

const sourceValue = z.string().max(64).regex(/^[a-z0-9-]*$/);
const sourceSchema = z.object({ servico: sourceValue.optional(), origem: sourceValue.optional(), path: sourceValue.optional() }).strict();

const base = {
  name: text(120, { min: 2 }),
  email: z
    .string()
    .transform((v) => oneLine(v).toLowerCase())
    .pipe(z.email().max(254)),
  company: optionalText(120),
  segment: optionalText(80),
  problem: text(2000, { min: 10, multiline: true }),
  systems: optionalText(500),
  deadline: optionalText(80),
  budget: optionalText(80),
  extra: optionalText(2000, { multiline: true }),
  source: sourceSchema.optional(),
  consent: z.literal(true),
  idempotencyKey: z.uuid().optional(),
  /** Honeypot: humans leave it empty. The API drops filled submissions silently. */
  website: z.string().optional(),
};

const variant = <S extends LeadService>(service: S) =>
  z.object({ ...base, service: z.literal(service), details: DETAILS[service].optional() }).strict();

export const leadRequestSchema = z.discriminatedUnion('service', [
  variant('automatizacao-de-processos'),
  variant('agentes-de-ia'),
  variant('desenvolvimento-de-software'),
  variant('desenvolvimento-web'),
  variant('integracoes-e-apis'),
  variant('outro'),
]);

export type LeadRequest = z.output<typeof leadRequestSchema>;

const FIELD_NAME = /^[A-Za-z][A-Za-z0-9.]{0,39}$/;

/** Names of invalid fields (dotted paths), never values and never user-supplied key names. */
export function leadInvalidFields(error: ZodError): string[] {
  const fields = new Set<string>();
  for (const issue of error.issues) {
    const path = issue.path.filter((p): p is string => typeof p === 'string').join('.');
    const name = issue.code === 'unrecognized_keys' ? path || 'unknown_field' : path || 'body';
    fields.add(FIELD_NAME.test(name) ? name : 'unknown_field');
  }
  return [...fields];
}
