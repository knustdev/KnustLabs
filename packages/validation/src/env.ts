import { z } from 'zod';

/** Server env. Secrets are optional until their phase; features check presence. */
export const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    /** true only behind a proxy that overwrites X-Forwarded-For (Vercel). */
    TRUST_PROXY: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
    API_ALLOWED_ORIGINS: z
      .string()
      .default('http://localhost:5173')
      .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean)),
    SUPABASE_URL: z.string().url().optional().or(z.literal('').transform(() => undefined)),
    SUPABASE_ANON_KEY: z.string().min(1).optional().or(z.literal('').transform(() => undefined)),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional().or(z.literal('').transform(() => undefined)),
    STRIPE_SECRET_KEY: z.string().regex(/^(sk|rk)_/).optional().or(z.literal('').transform(() => undefined)),
    STRIPE_WEBHOOK_SECRET: z.string().min(1).optional().or(z.literal('').transform(() => undefined)),
    STRIPE_PRICE_MENSAL: z.string().regex(/^price_/).optional().or(z.literal('').transform(() => undefined)),
    STRIPE_PRICE_ANUAL: z.string().regex(/^price_/).optional().or(z.literal('').transform(() => undefined)),
    STRIPE_PRICE_VITALICIO: z.string().regex(/^price_/).optional().or(z.literal('').transform(() => undefined)),
    CHECKOUT_SUCCESS_URL: z.string().url().optional().or(z.literal('').transform(() => undefined)),
    CHECKOUT_CANCEL_URL: z.string().url().optional().or(z.literal('').transform(() => undefined)),
    PORTAL_RETURN_URL: z.string().url().optional().or(z.literal('').transform(() => undefined)),
    LICENSE_HASH_PEPPER: z.string().min(16).optional().or(z.literal('').transform(() => undefined)),
    /** Sales alerts stay off unless RESEND_API_KEY, SALES_ALERT_EMAIL and SALES_ALERT_FROM are all set. */
    RESEND_API_KEY: z.string().regex(/^re_/).optional().or(z.literal('').transform(() => undefined)),
    SALES_ALERT_EMAIL: z.email().optional().or(z.literal('').transform(() => undefined)),
    SALES_ALERT_FROM: z.string().min(1).optional().or(z.literal('').transform(() => undefined)),
    /** POST /leads answers 503 unless exactly 'true'. The retention cron runs either way. */
    LEADS_INTAKE_ENABLED: z.enum(['true', 'false', '']).default('false').transform((v) => v === 'true'),
    /** Lead alerts (own recipient, no fallback to SALES_ALERT_*). Off unless RESEND_API_KEY, LEAD_ALERT_EMAIL and LEAD_ALERT_FROM are set. */
    LEAD_ALERT_EMAIL: z.email().optional().or(z.literal('').transform(() => undefined)),
    LEAD_ALERT_FROM: z.string().min(1).optional().or(z.literal('').transform(() => undefined)),
    SALES_ALERT_MODE: z.enum(['live', 'test', 'all']).optional().or(z.literal('').transform(() => undefined)).default('live'),
    CRON_SECRET: z.string().min(16).optional().or(z.literal('').transform(() => undefined)),
  })
  .superRefine((env, ctx) => {
    // Collecting leads without the cron secret would disable the retention purge.
    if (env.LEADS_INTAKE_ENABLED && !env.CRON_SECRET) {
      ctx.addIssue({ code: 'custom', path: ['CRON_SECRET'], message: 'required when LEADS_INTAKE_ENABLED is true' });
    }
    if (env.NODE_ENV !== 'production') return;
    for (const key of ['CHECKOUT_SUCCESS_URL', 'CHECKOUT_CANCEL_URL', 'PORTAL_RETURN_URL'] as const) {
      const value = env[key];
      if (value !== undefined && !value.startsWith('https://')) {
        ctx.addIssue({ code: 'custom', path: [key], message: 'must use https in production' });
      }
    }
  });
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(raw: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(raw);
  if (!result.success) {
    // Report variable names only, never values.
    const names = [...new Set(result.error.issues.map((i) => i.path.join('.')))].join(', ');
    throw new Error(`Invalid environment variables: ${names}`);
  }
  return result.data;
}
