import { fastify } from 'fastify';
import { buildApp } from './utils/app.js';
import { env } from './utils/env.js';

// Vercel detects the Fastify entrypoint (zero-config) by this file importing `fastify`
// and calling `listen()`; locally it is the same dev/prod server.
void fastify;

const app = buildApp();

app.listen({ port: env.PORT, host: env.HOST }).catch((error: unknown) => {
  app.log.error(error);
  process.exit(1);
});
