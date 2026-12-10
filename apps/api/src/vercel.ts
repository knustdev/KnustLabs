import type { IncomingMessage, ServerResponse } from 'node:http';
import { parseServerEnv } from '@knust/validation';
import { buildApp } from './app.js';

// Vercel serverless entry: one Fastify instance per warm container.
let ready: ReturnType<typeof boot> | undefined;
const boot = async () => {
  const app = await buildApp(parseServerEnv(process.env));
  await app.ready();
  return app;
};

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  ready ??= boot();
  const app = await ready;
  app.server.emit('request', req, res);
}
