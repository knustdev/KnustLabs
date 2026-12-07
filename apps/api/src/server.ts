import { parseServerEnv } from '@knust/validation';
import { buildApp } from './app.js';

const env = parseServerEnv(process.env);
const app = await buildApp(env);
await app.listen({ port: env.API_PORT, host: '0.0.0.0' });
