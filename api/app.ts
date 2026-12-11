import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyError, type FastifyInstance } from 'fastify';
import { adminDashboardRoutes } from './routes/admin-dashboard';
import { adminLeadsRoutes } from './routes/admin-leads';
import { authRoutes } from './routes/auth';
import { healthRoutes } from './routes/health';
import { leadRoutes } from './routes/leads';
import { quizRoutes } from './routes/quiz';
import { env } from './utils/env';
import { notFound } from './utils/http';

export function buildApp(): FastifyInstance {
  const app = Fastify({
    logger: env.NODE_ENV !== 'test',
  });

  const origins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  app.register(cors, { origin: origins });
  // Opt-in per route (config.rateLimit). Must be registered before the routes that use it.
  app.register(rateLimit, { global: false });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    const statusCode = error.statusCode ?? 500;

    if (statusCode >= 400 && statusCode < 500) {
      return reply.status(statusCode).send({ error: error.message });
    }

    request.log.error(error);
    return reply.status(500).send({ error: 'Erro interno.' });
  });

  app.setNotFoundHandler((_request, reply) => {
    const response = notFound({ error: 'Rota não encontrada.' });
    return reply.status(response.statusCode).send(response.body);
  });

  app.register(healthRoutes);
  app.register(quizRoutes);
  app.register(leadRoutes);
  app.register(authRoutes);
  app.register(adminLeadsRoutes, { prefix: '/admin' });
  app.register(adminDashboardRoutes, { prefix: '/admin' });

  return app;
}
