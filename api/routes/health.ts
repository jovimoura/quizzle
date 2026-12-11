import type { FastifyInstance } from 'fastify';
import { ok } from '../utils/http.js';

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async (_request, reply) => {
    const response = ok({ status: 'ok' });
    return reply.status(response.statusCode).send(response.body);
  });
}
