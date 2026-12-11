import { buildApp } from './app';
import { env } from './utils/env';

await buildApp().listen({ port: env.PORT, host: env.HOST });
