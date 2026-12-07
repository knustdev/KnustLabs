import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import type { ServerEnv } from '@knust/validation';

export async function buildApp(env: ServerEnv): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV === 'test' ? false : { redact: ['req.headers.authorization', 'req.headers.cookie'] },
    bodyLimit: 1_048_576,
  });

  await app.register(helmet);
  await app.register(cors, { origin: env.API_ALLOWED_ORIGINS, credentials: true });
  await app.register(rateLimit, { max: 120, timeWindow: '1 minute' });

  app.get('/health', async () => ({ status: 'ok' }));

  // Consistent error shape; never leak internals on 5xx.
  app.setErrorHandler((err: { statusCode?: number; message: string }, req, reply) => {
    const status = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
    if (status >= 500) req.log.error({ err }, 'unhandled error');
    reply.status(status).send({
      error: { code: status >= 500 ? 'internal_error' : 'request_error', message: status >= 500 ? 'Internal error' : err.message },
    });
  });
  app.setNotFoundHandler((_req, reply) => {
    reply.status(404).send({ error: { code: 'not_found', message: 'Not found' } });
  });

  return app;
}
