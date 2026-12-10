import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { ServerEnv } from '@knust/validation';

export interface SalesAlertSweeper {
  enabled: boolean;
  sweep(limit: number): Promise<number>;
}

const SWEEP_LIMIT = 10;
const digest = (value: string) => createHash('sha256').update(value).digest();

/**
 * Recovery for failed and lease-expired sales alerts, called by the daily Vercel cron.
 * Main path is opportunistic recovery in the webhook. Token: exact `Bearer <CRON_SECRET>`.
 */
export function registerSalesAlertRoutes(app: FastifyInstance, deps: { env: ServerEnv; dispatcher?: SalesAlertSweeper }): void {
  app.get('/internal/sales-alerts/retry', async (req, reply) => {
    const secret = deps.env.CRON_SECRET;
    // Checked before the token: an unavailable endpoint reveals nothing about auth.
    if (!secret || !deps.dispatcher?.enabled) {
      return reply.status(503).send({ error: { code: 'sales_alerts_unavailable', message: 'Sales alerts unavailable' } });
    }
    // Hashing both sides gives equal lengths for timingSafeEqual and hides the secret length.
    const authorized = timingSafeEqual(digest(req.headers.authorization ?? ''), digest(`Bearer ${secret}`));
    if (!authorized) return reply.status(401).send();
    try {
      return { processed: await deps.dispatcher.sweep(SWEEP_LIMIT) };
    } catch {
      return reply.status(500).send({ error: { code: 'sales_alerts_sweep_failed', message: 'Sweep failed' } });
    }
  });
}
